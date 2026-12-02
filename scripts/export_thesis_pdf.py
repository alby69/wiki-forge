#!/usr/bin/env python3
"""
scripts/export_thesis_pdf.py
Exports compiled thesis markdown (output/thesis_compiled.md) to PDF via Pandoc.

When a normalised CSL bibliography is available (``*_bibliography.json``) and
the markdown still contains Pandoc ``[@key]`` citations, citeproc is invoked
automatically with the template CSL style.  Already-resolved markdown (the
default output of ``generate_thesis.py``) is converted without citeproc so the
rendered bibliography is not duplicated.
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
except ImportError:  # imported as scripts.export_thesis_pdf
    from scripts.okf_common import check_json_schema, resolve_path

REPO_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CSL = REPO_ROOT / "templates" / "print" / "csl" / "apa.csl"
DEFAULT_TEMPLATE = REPO_ROOT / "templates" / "print" / "thesis.latex"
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


def export_pdf(
    input_md: Path,
    output_pdf: Path,
    pdf_engine: str = "xelatex",
    toc: bool = True,
    bibliography: str | Path | None = None,
    csl: str | Path | None = None,
    template: str | Path | None = None,
    citeproc: bool | None = None,
    title: str | None = None,
    author: str = "",
) -> bool:
    input_md = Path(input_md)
    output_pdf = Path(output_pdf)
    if not input_md.exists():
        print(
            f"Error: Input file '{input_md}' does not exist. Run scripts/generate_thesis.py first.",
            file=sys.stderr,
        )
        return False

    bib_path = _find_bibliography(input_md, str(bibliography) if bibliography else None)
    use_citeproc = _auto_citeproc(input_md, bib_path, citeproc)
    csl_path = resolve_path(str(csl)) if csl else DEFAULT_CSL
    template_path = resolve_path(str(template)) if template else DEFAULT_TEMPLATE

    cmd = ["pandoc", str(input_md), "-o", str(output_pdf)]
    if toc:
        cmd.extend(["--toc", "--toc-depth=3"])
    if template_path.exists():
        cmd.append(f"--template={template_path}")
    else:
        cmd.extend([
            "-V", "geometry:margin=2.5cm",
            "-V", "fontsize=11pt",
            "-V", "document-class=report",
        ])
    cmd.append(f"--pdf-engine={pdf_engine}")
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

    output_pdf.parent.mkdir(parents=True, exist_ok=True)
    print(f"📄 Running Pandoc export: {' '.join(cmd)}")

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
        if "pdf-engine" in res.stderr or "not found" in res.stderr:
            print(
                "Tip: ensure LaTeX (xelatex) or the selected PDF engine is installed on the host.",
                file=sys.stderr,
            )
        return False

    if not output_pdf.exists() or output_pdf.stat().st_size == 0:
        print("Error: Pandoc completed but the PDF was not written.", file=sys.stderr)
        return False
    print(f"✅ Thesis PDF successfully exported to '{output_pdf}'")
    return True


def main() -> int:
    check_json_schema("export_thesis_pdf")
    parser = argparse.ArgumentParser(description="Export compiled thesis markdown to PDF.")
    parser.add_argument("--input", default="output/thesis_compiled.md", help="Input compiled Markdown file")
    parser.add_argument("--output", default="output/thesis_final.pdf", help="Output PDF file")
    parser.add_argument(
        "--engine",
        default="xelatex",
        help="Pandoc PDF engine (e.g., xelatex, pdflatex, wkhtmltopdf, weasyprint)",
    )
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
        "--template",
        default="",
        help="Pandoc template (default: templates/print/thesis.latex)",
    )
    parser.add_argument("--title", default="", help="Document title metadata")
    parser.add_argument("--author", default="", help="Document author metadata")
    parser.add_argument("--citeproc", dest="citeproc", action="store_true", default=None, help="Force citeproc")
    parser.add_argument("--no-citeproc", dest="citeproc", action="store_false", help="Disable citeproc")
    parser.add_argument("--json", action="store_true", help="Output result as JSON object on stdout.")

    args = parser.parse_args()
    in_path = resolve_path(args.input, "output/thesis_compiled.md")
    out_pdf = resolve_path(args.output, "output/thesis_final.pdf")
    bib_path = resolve_path(args.bibliography) if args.bibliography else None
    csl_path = resolve_path(args.csl) if args.csl else DEFAULT_CSL
    template_path = resolve_path(args.template) if args.template else DEFAULT_TEMPLATE
    citeproc = _auto_citeproc(in_path, _find_bibliography(in_path, str(bib_path) if bib_path else None), args.citeproc)

    ok = export_pdf(
        in_path,
        out_pdf,
        pdf_engine=args.engine,
        toc=not args.no_toc,
        bibliography=bib_path,
        csl=csl_path,
        template=template_path,
        citeproc=citeproc,
        title=args.title or None,
        author=args.author,
    )
    if args.json:
        print(
            json.dumps(
                {
                    "status": "success" if ok else "error",
                    "output_path": str(out_pdf),
                    "citeproc": citeproc,
                    "bibliography": str(bib_path) if bib_path else "",
                    "csl": str(csl_path),
                    "template": str(template_path),
                }
            )
        )
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
