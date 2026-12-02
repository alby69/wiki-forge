"""Citation/bibliography coverage for the thesis compiler."""

from __future__ import annotations

import json

from scripts import generate_thesis


def _wiki(tmp_path):
    wiki = tmp_path / "wiki"
    wiki.mkdir()
    (wiki / "01-intro.md").write_text(
        "---\ntipo: capitolo_tesi\ntitolo: Intro\nmaturita: 80\n---\n"
        "A claim [@doe2024] with a group [@doe2024; @roe2020].\n",
        encoding="utf-8",
    )
    return wiki


def _refs(tmp_path):
    refs = tmp_path / "refs.bib"
    refs.write_text(
        "@article{doe2024,title={Alpha},author={Doe, John},year=2024}\n"
        "@book{roe2020,title={Beta},author={Roe, Ann},year=2020}\n",
        encoding="utf-8",
    )
    return refs


def test_build_thesis_resolves_citations_and_writes_sidecar(tmp_path):
    wiki = _wiki(tmp_path)
    refs = _refs(tmp_path)
    out = tmp_path / "thesis.md"
    sidecar = tmp_path / "thesis_bibliography.json"

    summary = generate_thesis.build_thesis(
        wiki,
        out,
        title="Tesi",
        bibliography_path=refs,
        bibliography_json_path=sidecar,
    )
    text = out.read_text(encoding="utf-8")
    assert "A claim (Doe, 2024) with a group (Doe, 2024; Roe, 2020)." in text
    assert "## Bibliografia" in text
    assert "[@doe2024]" in text  # bibliography labels keep the cite key
    assert summary["bibliography_entries"] == 2
    assert summary["unresolved_citations"] == []
    assert json.loads(sidecar.read_text(encoding="utf-8"))[0]["id"] == "doe2024"


def test_build_thesis_can_keep_citations_for_citeproc(tmp_path):
    wiki = _wiki(tmp_path)
    refs = _refs(tmp_path)
    out = tmp_path / "thesis.md"

    summary = generate_thesis.build_thesis(
        wiki,
        out,
        bibliography_path=refs,
        citation_mode="keep",
        include_bibliography=False,
    )
    text = out.read_text(encoding="utf-8")
    assert "[@doe2024; @roe2020]" in text
    assert "## Bibliografia" not in text
    assert summary["citation_mode"] == "keep"


def test_build_thesis_reports_unknown_citations(tmp_path):
    wiki = _wiki(tmp_path)
    (wiki / "01-intro.md").write_text(
        "---\ntipo: capitolo_tesi\ntitolo: Intro\n---\nMissing [@unknown].\n",
        encoding="utf-8",
    )
    out = tmp_path / "thesis.md"
    summary = generate_thesis.build_thesis(wiki, out, bibliography_path=_refs(tmp_path))
    assert summary["unresolved_citations"] == ["unknown"]
    assert "[@unknown]" in out.read_text(encoding="utf-8")
