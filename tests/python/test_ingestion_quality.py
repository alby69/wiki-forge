from __future__ import annotations

import json
import sys
from pathlib import Path
from zipfile import ZipFile

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))

import conv2md
import ingest_queue
from src.backend.wikiforge.api import health


DOCX_XML = """<?xml version="1.0"?><w:document><w:body><w:tbl><w:tr><w:tc>cell</w:tc></w:tr></w:tbl></w:body></w:document>"""


@pytest.fixture()
def isolated_queue(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    state_root = tmp_path / "state"
    monkeypatch.setenv("WIKIFORGE_PYTHON_STATE_ROOT", str(state_root))
    monkeypatch.setattr(
        conv2md,
        "init_db",
        lambda: ingest_queue.init_db(tmp_path / "queue.db"),
    )
    return state_root


def _docx(path: Path) -> None:
    with ZipFile(path, "w") as archive:
        archive.writestr("word/document.xml", DOCX_XML)
        archive.writestr("word/media/image1.png", b"fake-image")


def test_twenty_heterogeneous_documents_report_every_loss(
    tmp_path: Path,
    isolated_queue: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(conv2md, "check_pandoc", lambda: True)
    monkeypatch.setattr(
        conv2md,
        "convert_with_pandoc",
        lambda source, output, from_format: output.write_text("# Title\n\nplain text only\n", encoding="utf-8"),
    )
    monkeypatch.setattr(
        conv2md,
        "convert_pdf",
        lambda source, output, use_ocr: output.write_text("", encoding="utf-8"),
    )
    sources = tmp_path / "sources"
    sources.mkdir()
    outputs = tmp_path / "raw"

    for index in range(5):
        (sources / f"clean_{index}.md").write_text(
            f"---\ntitle: Clean {index}\ntype: Article\n---\n\n# Clean {index}\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n![diagram](diagram.png)\n",
            encoding="utf-8",
        )
    for index in range(5):
        (sources / f"legacy_{index}.txt").write_bytes(
            f"Il contesto storico numero {index} parla di Roma e della sua storia à Napoli. ".encode("latin-1")
        )
    for index in range(5):
        _docx(sources / f"office_{index}.docx")
    for index in range(5):
        (sources / f"scan_{index}.pdf").write_bytes(b"%PDF-1.4 fake scan")

    ok, skipped, failed, report = conv2md.process_folder(
        sources,
        outputs,
        use_ocr=True,
        quiet=True,
        repo_root=tmp_path,
    )

    assert ok + skipped == 20
    assert failed == 0
    report_file = isolated_queue / "health" / "ingestion" / "latest.json"
    assert report_file.is_file()
    assert json.loads(report_file.read_text(encoding="utf-8"))["summary"]["files"] == 20

    by_source = {Path(row["source"]).name: row for row in report["files"]}
    assert "lost_tables" in by_source["office_0.docx"]["risk_flags"]
    assert "lost_images" in by_source["office_0.docx"]["risk_flags"]
    assert "empty_text" in by_source["scan_0.pdf"]["risk_flags"]
    assert "encoding_fallback" in by_source["legacy_0.txt"]["risk_flags"]
    assert report["summary"]["losses"] >= 10
    assert report["summary"]["warnings"] >= 10


def test_reingest_is_idempotent_and_skips_near_duplicates(
    tmp_path: Path,
    isolated_queue: Path,
) -> None:
    sources = tmp_path / "sources"
    sources.mkdir()
    outputs = tmp_path / "raw"
    base = "The quick brown fox jumps over the lazy dog near the river every single morning. " * 4
    (sources / "a.md").write_text(base, encoding="utf-8")
    (sources / "b.md").write_text(base.replace("river", "stream"), encoding="utf-8")
    (sources / "c.md").write_text(base, encoding="utf-8")

    first = conv2md.process_folder(sources, outputs, False, quiet=True, repo_root=tmp_path)
    first_files = sorted(path.name for path in outputs.glob("*.md"))
    assert first[0] == 1
    assert first[3]["summary"]["duplicates"] == 2
    assert len(first_files) == 1

    second = conv2md.process_folder(sources, outputs, False, quiet=True, repo_root=tmp_path)
    second_files = sorted(path.name for path in outputs.glob("*.md"))
    assert second[0] == 0
    assert second[1] == 3
    assert second_files == first_files


def test_health_exposes_ingestion_warnings(tmp_path: Path, isolated_queue: Path) -> None:
    inputs = tmp_path / "sources"
    inputs.mkdir()
    (inputs / "empty.txt").write_bytes(b"")
    conv2md.process_folder(inputs, tmp_path / "raw", False, quiet=True, repo_root=tmp_path)

    wiki = tmp_path / "wiki"
    wiki.mkdir()
    result = health.compute_health_metrics(tmp_path, wiki_dir=wiki)

    assert result["metrics"]["ingestion_report_available"] is True
    assert result["metrics"]["ingestion_warnings"] >= 1
