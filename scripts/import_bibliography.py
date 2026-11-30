#!/usr/bin/env python3
"""Import BibTeX or CSL-JSON into a wiki note with cite_keys."""

import argparse
import json
import re
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]


def parse_bibtex(text: str):
    entries = []
    # Match @type{key, ... }
    for m in re.finditer(r"@(\w+)\s*\{\s*([^,]+)\s*,(.*?)\}", text, re.S):
        etype = m.group(1)
        key = m.group(2).strip()
        body = m.group(3)
        fields = {}
        for fm in re.finditer(r"(\w+)\s*=\s*\{([^}]*)\}", body):
            fields[fm.group(1).lower()] = fm.group(2).strip()
        for fm in re.finditer(r'(\w+)\s*=\s*"([^"]*)"', body):
            fields[fm.group(1).lower()] = fm.group(2).strip()
        entries.append({"cite_key": key, "type": etype, "fields": fields})
    return entries


def parse_csl_json(text: str):
    data = json.loads(text)
    if isinstance(data, dict):
        data = [data]
    out = []
    for item in data:
        key = item.get("id") or item.get("cite_key") or item.get("key")
        out.append({"cite_key": key, "type": item.get("type", "article"), "fields": item})
    return out


def main():
    parser = argparse.ArgumentParser(description="Import bibliography into wiki")
    parser.add_argument("input", help="Path to .bib or .json file")
    parser.add_argument("--output", default="wiki/bibliography.md", help="Output wiki note")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()

    text = Path(args.input).read_text(encoding="utf-8")
    if args.input.lower().endswith(".json"):
        entries = parse_csl_json(text)
    else:
        entries = parse_bibtex(text)

    lines = ["---", "title: Bibliography", "status: draft", "---", "", "# Bibliography", ""]
    for e in entries:
        key = e["cite_key"]
        fields = e["fields"]
        title = fields.get("title", key)
        author = fields.get("author", "")
        year = fields.get("year", "")
        lines.append(f"- [@{key}] {author} ({year}). {title}".strip())
    out_path = REPO_ROOT / args.output
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Imported {len(entries)} entries to {out_path}")
    if args.json:
        print(json.dumps({"count": len(entries), "output": str(out_path)}))


if __name__ == "__main__":
    main()
