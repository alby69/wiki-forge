#!/usr/bin/env python3
"""Export a static site containing only stable notes (no raw/)."""

import argparse
import json
import os
import re
import shutil
from pathlib import Path

try:
    import frontmatter
except Exception:  # pragma: no cover
    frontmatter = None

REPO_ROOT = Path(__file__).resolve().parents[1]


def parse_frontmatter(text: str):
    if frontmatter is not None:
        try:
            post = frontmatter.loads(text)
            return dict(post.metadata), post.content
        except Exception:
            pass
    # minimal fallback
    m = re.match(r"^---\n(.*?)\n---\n(.*)$", text, re.S)
    if not m:
        return {}, text
    meta = {}
    for line in m.group(1).splitlines():
        if ":" in line:
            k, v = line.split(":", 1)
            meta[k.strip()] = v.strip().strip('"').strip("'")
    return meta, m.group(2)


def is_stable(meta: dict) -> bool:
    status = str(meta.get("status", "")).lower()
    return status == "stable"


def main():
    parser = argparse.ArgumentParser(description="Export static site of stable notes")
    parser.add_argument("--wiki", default="wiki", help="Wiki directory relative to repo root or absolute")
    parser.add_argument("--output", default="output/static-site", help="Output directory")
    parser.add_argument("--json", action="store_true", help="Emit JSON summary")
    args = parser.parse_args()

    wiki_dir = Path(args.wiki)
    if not wiki_dir.is_absolute():
        wiki_dir = REPO_ROOT / wiki_dir
    out_dir = Path(args.output)
    if not out_dir.is_absolute():
        out_dir = REPO_ROOT / out_dir

    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    exported = []
    skipped = []
    for md in sorted(wiki_dir.rglob("*.md")):
        rel = md.relative_to(wiki_dir)
        if any(part == "raw" or part.startswith("raw") for part in rel.parts):
            skipped.append(str(rel))
            continue
        text = md.read_text(encoding="utf-8")
        meta, content = parse_frontmatter(text)
        if not is_stable(meta):
            skipped.append(str(rel))
            continue
        target = out_dir / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(text, encoding="utf-8")
        exported.append(str(rel))

    index = {"exported": exported, "skipped": skipped, "count": len(exported)}
    (out_dir / "index.json").write_text(json.dumps(index, indent=2), encoding="utf-8")
    print(f"Exported {len(exported)} stable notes to {out_dir}")
    if args.json:
        print(json.dumps(index))

if __name__ == "__main__":
    main()
