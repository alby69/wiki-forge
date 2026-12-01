#!/usr/bin/env python3
"""Generate a benchmark vault with N notes.

The vault is deterministic for a given ``--seed`` so repeated runs produce
byte-identical output. Notes carry a realistic mix of frontmatter, tags,
statuses (stable/draft) and wikilinks forming a connected graph.
"""

import argparse
import random
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]

TAGS = [
    "architecture", "agent", "llm", "python", "research", "study", "graph",
    "audit", "reindex", "knowledge", "ontology", "thesis", "notes", "drafting",
    "stable", "review", "source", "concept", "tool", "workflow",
]
FOLDERS = ["wiki", "concepts", "notes", "topics", "archive"]


def generate(count: int, output: Path, seed: int) -> None:
    rng = random.Random(seed)
    wiki = output / "wiki"
    wiki.mkdir(parents=True, exist_ok=True)

    base_year = 2026

    for i in range(count):
        folder = rng.choice(FOLDERS)
        target_dir = wiki if folder == "wiki" else wiki / folder
        target_dir.mkdir(parents=True, exist_ok=True)

        status = "stable" if rng.random() < 0.7 else "draft"
        tags = sorted(rng.sample(TAGS, rng.randint(1, 4)))
        link_count = rng.randint(2, 5)
        link_targets = []
        for _ in range(link_count):
            j = rng.randrange(count)
            if j != i:
                link_targets.append(f"note-{j}")
        seen = set()
        unique_links = []
        for t in link_targets:
            if t not in seen:
                seen.add(t)
                unique_links.append(t)

        day = (i % 28) + 1
        month = (i % 12) + 1
        created = f"{base_year}-{month:02d}-{day:02d}T10:00:00Z"
        updated = f"{base_year}-{month:02d}-{day:02d}T11:00:00Z"

        links_md = ", ".join(f"[[{t}]]" for t in unique_links)
        tags_yaml = "[" + ", ".join(tags) + "]"

        content = (
            "---\n"
            f"title: Note {i}\n"
            f"status: {status}\n"
            f"tags: {tags_yaml}\n"
            f"created: {created}\n"
            f"updated: {updated}\n"
            "---\n\n"
            f"# Note {i}\n\n"
            f"Content for note {i}. This note discusses {tags[0]} and {tags[-1]}.\n\n"
            f"Related: {links_md}.\n"
        )

        (target_dir / f"note-{i}.md").write_text(content, encoding="utf-8")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--count", type=int, default=1000)
    parser.add_argument("--output", default="output/bench-vault")
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    out = Path(args.output)
    if not out.is_absolute():
        out = REPO_ROOT / out
    generate(args.count, out, args.seed)
    print(f"Generated {args.count} notes in {out / 'wiki'}")


if __name__ == "__main__":
    main()
