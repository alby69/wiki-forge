#!/usr/bin/env python3
"""Generate a benchmark vault with N notes."""

import argparse
import os
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, default=1000)
    parser.add_argument("--output", default="output/bench-vault")
    args = parser.parse_args()

    out = Path(args.output)
    if not out.is_absolute():
        out = REPO_ROOT / out
    wiki = out / "wiki"
    wiki.mkdir(parents=True, exist_ok=True)

    for i in range(args.count):
        (wiki / f"note-{i}.md").write_text(
            f"---\ntitle: Note {i}\nstatus: stable\n---\n\n# Note {i}\n\nContent {i}.\n",
            encoding="utf-8",
        )
    print(f"Generated {args.count} notes in {wiki}")


if __name__ == "__main__":
    main()
