#!/usr/bin/env python3
"""Import BibTeX, CSL-JSON or Zotero JSON into a wiki bibliography note."""

from __future__ import annotations

import argparse
import json

try:  # script execution puts scripts/ on sys.path
    from bibliography import bibliography_summary, load_bibliography, render_bibliography_note, write_csl_json
    from okf_common import check_json_schema, resolve_path
except ImportError:  # imported as scripts.import_bibliography
    from scripts.bibliography import (
        bibliography_summary,
        load_bibliography,
        render_bibliography_note,
        write_csl_json,
    )
    from scripts.okf_common import check_json_schema, resolve_path


def main() -> int:
    check_json_schema("import_bibliography")
    parser = argparse.ArgumentParser(description="Import a bibliography into the wiki")
    parser.add_argument("input", help="Path to a .bib, CSL-JSON or Zotero JSON file")
    parser.add_argument("--output", default="wiki/bibliography.md", help="Output wiki note")
    parser.add_argument(
        "--format",
        choices=["auto", "bibtex", "csl-json", "zotero"],
        default="auto",
        help="Input format (auto-detected by default)",
    )
    parser.add_argument(
        "--bibliography-json",
        default="",
        help="Optional path for the normalised CSL-JSON written for Pandoc",
    )
    parser.add_argument("--title", default="Bibliography", help="Wiki note title")
    parser.add_argument("--status", default="draft", help="Wiki note status")
    parser.add_argument("--json", action="store_true", help="Emit a JSON summary")
    args = parser.parse_args()

    input_path = resolve_path(args.input)
    if not input_path.exists():
        print(f"Error: input file '{args.input}' does not exist.", flush=True)
        return 1

    try:
        entries = load_bibliography(input_path, args.format)
    except (ValueError, json.JSONDecodeError) as exc:
        print(f"Error: cannot parse bibliography: {exc}", flush=True)
        return 1

    out_path = resolve_path(args.output, "wiki/bibliography.md")
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(render_bibliography_note(entries, args.title, args.status), encoding="utf-8")

    json_path = ""
    if args.bibliography_json:
        json_path = str(write_csl_json(entries, resolve_path(args.bibliography_json)))

    summary = bibliography_summary(entries)
    print(f"Imported {summary['count']} entries to {out_path}")
    if json_path:
        print(f"CSL-JSON written to {json_path}")
    if args.json:
        print(
            json.dumps(
                {
                    "status": "success",
                    "count": summary["count"],
                    "keys": summary["keys"],
                    "output": str(out_path),
                    "bibliography_json": json_path,
                },
                ensure_ascii=False,
            )
        )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
