#!/usr/bin/env python3
"""Export compiled wiki/thesis Markdown to DOCX via Pandoc.

This is the Word counterpart of ``export_thesis_pdf.py``.  It accepts the same
normalised CSL-JSON bibliography, so citations can be rendered by citeproc or
left already resolved in the Markdown.
"""

from __future__ import annotations

import argparse
import datetime as _dt
import json
import re
import subprocess
import sys
from pathlib import Path

try:
    from okf_common import check_json_schema, resolve_path
except ImportError:  # imported as scripts.export_docx
    from scripts.okf_common import check_json_schema, resolve_path

REPO_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CSL = REPO_ROOT / "templates" / "print" / "csl" / "apa.csl"
DEFAULT_REFERENCE_DOC = REPO_ROOT / "templates" / "print" / "reference.docx"
CITATION_RE = re.compile(r"\[[^\]]*@[A-Za-z0-9_:\-.]")
TITLE_RE = re.compile(r"^#\s+(.+)$", re.MULTILINE)


def _read_title(input_md: Path) -> str:
    try:
        text = input_md.read_text(encoding="utf-8")
    except OSError:
        return input_md.stem.replace("_", " ").title()
    match = TITLE_RE.search(text)
    return match.group(1).strip() if match else input_md.stem.replace("_", " ").title()


def _find_bibliography(input_md: Path, explicit: str | None) -> Path | None:
    if explicit:
        candidate = resolve_path(explicit)
        return candidate if candidate.exists() else None
    for candidate in (
        input_md.with_name(f"{input_md.stem}_bibliography.json"),
        REPO_ROOT / "output" / "thesis_bibliography.json",
        REPO_ROOT / "output" / f"{input_md.stem}_bibliography.json",
    ):
        if candidate.exists():
            return candidate
    return None


def _auto_citeproc(input_md: Path, bibliography: Path | None, requested: bool | None) -> bool:
    if requested is not None:
        return requested
    if bibliography is None:
        return False
    if isinstance(bibliography, Path) and not bibliography.exists():
        return False
    try:
        text = input_md.read_text(encoding="utf-8")
    except OSError:
        return False
    return bool(CITATION_RE.search(text))


def export_docx(
    input_md: Path,
    output_docx: Path,
    toc: bool = True,
    bibliography: str | Path | None = None,
    csl: str | Path | None = None,
    reference_doc: str | Path | None = None,
    citeproc: bool | None = None,
    title: str | None = None,
    author: str = "",
) -> bool:
    input_md = Path(input_md)
    output_docx = Path(output_docx)
    if not input_md.exists():
        print(
            f"Error: Input file '{input_md}' does not exist. Run scripts/generate_thesis.py first.",
            file=sys.stderr,
        )
        return False

    bib_path = _find_bibliography(input_md, str(bibliography) if bibliography else None)
    use_citeproc = _auto_citeproc(input_md, bib_path, citeproc)
    csl_path = resolve_path(str(csl)) if csl else DEFAULT_CSL
    reference_path = resolve_path(str(reference_doc)) if reference_doc else DEFAULT_REFERENCE_DOC

    cmd = ["pandoc", str(input_md), "-o", str(output_docx)]
    if toc:
        cmd.extend(["--toc", "--toc-depth=3"])
    if reference_path.exists():
        cmd.append(f"--reference-doc={reference_path}")
    cmd.extend([
        "--metadata", f"title={title or _read_title(input_md)}",
        "--metadata", f"author={author}",
        "--metadata", f"date={_dt.date.today().isoformat()}",
    ])
    if use_citeproc:
        cmd.append("--citeproc")
        if bib_path is not None:
            cmd.append(f"--bibliography={bib_path}")
        if csl_path.exists():
            cmd.append(f"--csl={csl_path}")

    output_docx.parent.mkdir(parents=True, exist_ok=True)
    print(f"📄 Running Pandoc DOCX export: {' '.join(cmd)}")

    try:
        res = subprocess.run(cmd, capture_output=True, text=True)
    except FileNotFoundError:
        print(
            "Error: Pandoc is not installed or not on PATH. Install it from https://pandoc.org/.",
            file=sys.stderr,
        )
        return False
    if res.returncode != 0:
        print(f"⚠️ Pandoc error:\n{res.stderr}", file=sys.stderr)
        return False

    if not output_docx.exists() or output_docx.stat().st_size == 0:
        print("Error: Pandoc completed but the DOCX was not written.", file=sys.stderr)
        return False
    with output_docx.open("rb") as handle:
        if handle.read(2) != b"PK":
            print("Error: the generated DOCX is not a valid ZIP/Office document.", file=sys.stderr)
            return False
    print(f"✅ Thesis DOCX successfully exported to '{output_docx}'")
    return True


def main() -> int:
    check_json_schema("export_docx")
    parser = argparse.ArgumentParser(description="Export compiled Markdown to DOCX.")
    parser.add_argument("--input", default="output/thesis_compiled.md", help="Input Markdown file")
    parser.add_argument("--output", default="output/thesis_final.docx", help="Output DOCX file")
    parser.add_argument("--no-toc", action="store_true", help="Disable Table of Contents")
    parser.add_argument(
        "--bibliography",
        default="",
        help="CSL-JSON bibliography (default: <input>_bibliography.json when present)",
    )
    parser.add_argument(
        "--csl",
        default="",
        help="CSL style file (default: templates/print/csl/apa.csl)",
    )
    parser.add_argument(
        "--reference-doc",
        default="",
        help="Optional Word reference document (templates/print/reference.docx)",
    )
    parser.add_argument("--title", default="", help="Document title metadata")
    parser.add_argument("--author", default="", help="Document author metadata")
    parser.add_argument("--citeproc", dest="citeproc", action="store_true", default=None, help="Force citeproc")
    parser.add_argument("--no-citeproc", dest="citeproc", action="store_false", help="Disable citeproc")
    parser.add_argument("--json", action="store_true", help="Output result as JSON object on stdout.")

    args = parser.parse_args()
    in_path = resolve_path(args.input, "output/thesis_compiled.md")
    out_docx = resolve_path(args.output, "output/thesis_final.docx")
    bib_path = resolve_path(args.bibliography) if args.bibliography else None
    csl_path = resolve_path(args.csl) if args.csl else DEFAULT_CSL
    reference_path = resolve_path(args.reference_doc) if args.reference_doc else DEFAULT_REFERENCE_DOC
    citeproc = _auto_citeproc(in_path, _find_bibliography(in_path, str(bib_path) if bib_path else None), args.citeproc)

    ok = export_docx(
        in_path,
        out_docx,
        toc=not args.no_toc,
        bibliography=bib_path,
        csl=csl_path,
        reference_doc=reference_path,
        citeproc=citeproc,
        title=args.title or None,
        author=args.author,
    )
    if args.json:
        print(
            json.dumps(
                {
                    "status": "success" if ok else "error",
                    "output_path": str(out_docx),
                    "citeproc": citeproc,
                    "bibliography": str(bib_path) if bib_path else "",
                    "csl": str(csl_path),
                    "reference_doc": str(reference_path) if reference_path.exists() else "",
                }
            )
        )
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
