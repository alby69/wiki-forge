"""Phase 105 — ROADMAP consistency checker."""

import json
import sys
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parents[2] / "scripts"
sys.path.insert(0, str(SCRIPTS))

import check_roadmap  # noqa: E402
import gen_doc_metrics  # noqa: E402

MANIFEST_PREFIX = "export const COMMAND_MANIFEST: CommandManifest = "
FIELDS = {
    "routes": "routes",
    "busCommands": "busCommands",
    "slashCommands": "slashCommands",
    "implementedSlashCommands": "implementedSlashCommands",
    "mcpTools": "mcpTools",
    "gaps": "gaps",
}


def _write_manifest(tmp_path: Path) -> None:
    path = tmp_path / "src/shared/api/generated/commandManifest.generated.ts"
    path.parent.mkdir(parents=True, exist_ok=True)
    manifest = {field: [] for field in FIELDS.values()}
    path.write_text(MANIFEST_PREFIX + json.dumps(manifest) + ";\n", encoding="utf-8")


def _roadmap(status: str = "✅", done: bool = True) -> str:
    body = (
        "| # | Phase | Status | Notes |\n"
        "|---|---|---|---|\n"
        f"| 90 | Titolo | {status} | nota |\n"
        "\n"
        "## Phase 90 — Titolo "
        + ("✅ Done" if status == "✅" else "🔄 In progress")
        + "\n\n"
        "**Goal:** Verifica.\n\n"
    )
    if done:
        body += "**Done:**\n- Evidenza.\n"
    return body


def _fixture(tmp_path: Path, roadmap: str) -> Path:
    _write_manifest(tmp_path)
    counts = gen_doc_metrics.load_counts(tmp_path)
    block = gen_doc_metrics.render_metrics(counts)
    (tmp_path / "ROADMAP.md").write_text(roadmap + "\n" + block + "\n", encoding="utf-8")
    return tmp_path


def test_valid_roadmap_passes(tmp_path: Path) -> None:
    root = _fixture(tmp_path, _roadmap())
    assert check_roadmap.check(root) == []


def test_dashboard_status_mismatch_fails(tmp_path: Path) -> None:
    root = _fixture(tmp_path, _roadmap(status="⬜", done=False))
    errors = check_roadmap.check(root)
    assert any("status mismatch" in error for error in errors)


def test_duplicate_section_fails(tmp_path: Path) -> None:
    roadmap = _roadmap() + "\n## Phase 90 — Titolo ✅ Done\n"
    root = _fixture(tmp_path, roadmap)
    errors = check_roadmap.check(root)
    assert any("Duplicate Phase 90" in error for error in errors)


def test_done_phase_without_done_block_fails(tmp_path: Path) -> None:
    root = _fixture(tmp_path, _roadmap(done=False))
    errors = check_roadmap.check(root)
    assert any("has no **Done:**" in error for error in errors)


def test_stale_metrics_block_fails(tmp_path: Path) -> None:
    root = _fixture(tmp_path, _roadmap())
    path = root / "ROADMAP.md"
    path.write_text(path.read_text(encoding="utf-8").replace("| Gap noti | 0 |", "| Gap noti | 3 |"), encoding="utf-8")
    errors = check_roadmap.check(root)
    assert any("metrics block is stale" in error for error in errors)
