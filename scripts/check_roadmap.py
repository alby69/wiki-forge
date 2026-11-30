#!/usr/bin/env python3
"""Check ROADMAP.md for internal consistency and manifest-derived metrics."""

import argparse
import re
import sys
from pathlib import Path

SCRIPTS_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPTS_DIR.parent
sys.path.insert(0, str(SCRIPTS_DIR))

import gen_doc_metrics  # noqa: E402

STATUS_EMOJIS = ("✅", "🔄", "⬜")
PHASE_ID_RE = re.compile(r"^\d+[a-z]?$")
DASHBOARD_RE = re.compile(r"^\|\s*(\d+[a-z]?)\s*\|.*\|\s*([✅🔄⬜])\s*\|")
HEADING_RE = re.compile(
    r"^## Phase\s+(\d+[a-z]?)\s+—\s+(?P<title>.*?)\s+"
    r"(?P<status>[✅🔄⬜])\s+(?:Done|In progress|Todo)\s*$"
)


def _read_roadmap(repo_root: Path) -> str:
    path = repo_root / "ROADMAP.md"
    if not path.exists():
        raise FileNotFoundError(f"ROADMAP.md is missing: {path}")
    return path.read_text(encoding="utf-8")


def _parse_dashboard(content: str) -> dict[str, str]:
    statuses: dict[str, str] = {}
    for line in content.splitlines():
        match = DASHBOARD_RE.match(line)
        if not match:
            continue
        phase_id, status = match.groups()
        if PHASE_ID_RE.match(phase_id):
            statuses[phase_id] = status
    return statuses


def _parse_headings(content: str) -> tuple[dict[str, tuple[str, str]], dict[str, str]]:
    headings: dict[str, tuple[str, str]] = {}
    bodies: dict[str, str] = {}
    lines = content.splitlines()
    current: str | None = None
    body: list[str] = []
    for line in lines:
        match = HEADING_RE.match(line)
        if match:
            if current is not None:
                bodies[current] = "\n".join(body)
            phase_id = match.group(1)
            title = match.group("title").strip()
            status = match.group("status")
            if phase_id in headings:
                headings[phase_id + "#duplicate"] = (title, status)
            headings[phase_id] = (title, status)
            current = phase_id
            body = []
            continue
        if current is not None:
            body.append(line)
    if current is not None:
        bodies[current] = "\n".join(body)
    return headings, bodies


def _check_metrics(repo_root: Path, content: str) -> list[str]:
    errors: list[str] = []
    start_marker = gen_doc_metrics.METRICS_START
    end_marker = gen_doc_metrics.METRICS_END
    if content.count(start_marker) != 1 or content.count(end_marker) != 1:
        errors.append("ROADMAP.md must contain exactly one generated metrics block marker pair.")
        return errors
    start = content.index(start_marker)
    end = content.index(end_marker) + len(end_marker)
    actual = content[start:end]
    expected = gen_doc_metrics.render_metrics(gen_doc_metrics.load_counts(repo_root))
    if actual != expected:
        errors.append("ROADMAP.md metrics block is stale; regenerate it with scripts/gen_doc_metrics.py.")
    return errors


def check(repo_root: Path) -> list[str]:
    content = _read_roadmap(repo_root)
    dashboard = _parse_dashboard(content)
    headings, bodies = _parse_headings(content)
    errors: list[str] = []

    for phase_id in sorted(set(headings) - set(dashboard)):
        errors.append(f"Phase {phase_id} has a section but no Progress dashboard row.")
    for phase_id in sorted(set(dashboard) - set(headings)):
        errors.append(f"Phase {phase_id} has a Progress dashboard row but no section.")
    for phase_id in sorted(set(dashboard) & set(headings)):
        title, section_status = headings[phase_id]
        if dashboard[phase_id] != section_status:
            errors.append(
                f"Phase {phase_id} status mismatch: dashboard {dashboard[phase_id]}, section {section_status}."
            )

    seen_titles: dict[str, str] = {}
    for phase_id, (title, _status) in sorted(headings.items()):
        if phase_id.endswith("#duplicate"):
            errors.append(f"Duplicate Phase {phase_id.split('#')[0]} section title.")
            continue
        normalized = title.casefold()
        if normalized in seen_titles:
            errors.append(
                f"Duplicate phase title: {phase_id} repeats Phase {seen_titles[normalized]}."
            )
        else:
            seen_titles[normalized] = phase_id

    for phase_id, (title, status) in sorted(headings.items()):
        if phase_id.endswith("#duplicate") or status != "✅":
            continue
        if "**Done:**" not in bodies.get(phase_id, ""):
            errors.append(f"Phase {phase_id} is ✅ but has no **Done:** section.")

    errors.extend(_check_metrics(repo_root, content))
    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=REPO_ROOT, help="repository root")
    args = parser.parse_args()
    errors = check(args.root.resolve())
    if errors:
        print("ROADMAP verification failed:")
        for error in errors:
            print(f"  - {error}")
        return 1
    print("ROADMAP verification passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
