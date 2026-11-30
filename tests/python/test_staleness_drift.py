import hashlib
from pathlib import Path

from scripts.ontology_rules import run_ontology_checks
from src.backend.wikiforge.api.health import count_contradictions, count_source_drift


def write_note(path: Path, note_id: str, body: str, sources=None) -> None:
    source_lines = ""
    if sources:
        source_lines = "sources:\n" + "".join(
            f"  - resource: {resource}\n    sha256: {digest}\n" for resource, digest in sources
        )
    path.write_text(
        "---\n"
        f"title: {note_id}\n"
        "type: concept\n"
        "status: draft\n"
        f"{source_lines}"
        "---\n\n"
        f"{body}\n",
        encoding="utf-8",
    )


def test_seeded_contradictions_are_detected_without_auto_fixes(tmp_path: Path) -> None:
    wiki_dir = tmp_path / "wiki"
    wiki_dir.mkdir()
    write_note(wiki_dir / "target.md", "target", "Target.")
    for index in range(1, 6):
        write_note(
            wiki_dir / f"claim-{index}.md",
            f"claim-{index}",
            "[[supports::target]] [[contradicts::target]]",
        )

    result = run_ontology_checks(wiki_dir, repo_root=tmp_path)
    contradictions = [v for v in result["violations"] if "Contradictory Claims" in v["rule"]]
    assert len(contradictions) >= 4

    notes = []
    for path in wiki_dir.glob("*.md"):
        notes.append({"id": path.stem.lower(), "content": path.read_text(encoding="utf-8"), "frontmatter": {}})
    assert count_contradictions(notes) == 5
    for path in wiki_dir.glob("claim-*.md"):
        assert "[[supports::target]]" in path.read_text(encoding="utf-8")


def test_source_drift_marks_note_for_review(tmp_path: Path) -> None:
    raw_dir = tmp_path / "raw"
    raw_dir.mkdir()
    source = raw_dir / "paper.md"
    source.write_text("originale", encoding="utf-8")
    stale_digest = hashlib.sha256(b"versione precedente").hexdigest()

    wiki_dir = tmp_path / "wiki"
    wiki_dir.mkdir()
    write_note(
        wiki_dir / "drifted.md",
        "drifted",
        "Affermazione ancorata.",
        sources=[("raw/paper.md", stale_digest)],
    )

    result = run_ontology_checks(wiki_dir, repo_root=tmp_path)
    drift = [v for v in result["violations"] if "Source Drift" in v["rule"]]
    assert len(drift) == 1

    note = {
        "id": "drifted",
        "content": (wiki_dir / "drifted.md").read_text(encoding="utf-8"),
        "frontmatter": {"sources": [{"resource": "raw/paper.md", "sha256": stale_digest}]},
    }
    assert count_source_drift([note], tmp_path) == 1
