#!/usr/bin/env python3
"""
conv2md.py — Convert source documents to Markdown for an LLM Wiki.

WHAT THIS DOES
--------------
This script turns your original documents (PDF, EPUB, DOCX) and plain-text
notes (MD, TXT) into clean Markdown files inside the `raw/` inbox, ready for
the LLM agent to read and compile into the wiki.

It is intentionally small and dependency-light (Unix KISS philosophy):
  * PDF  -> pymupdf4llm  (fast, CPU-only, LLM-friendly text extraction)
  * EPUB -> pandoc        (preserves chapters and structure)
  * DOCX -> pandoc        (good fidelity for headings, lists, tables)
  * MD/TXT -> direct copy (e.g. notes captured with Obsidian Web Clipper)

DESIGN PRINCIPLES
-----------------
  * Decoupled: one clear job (format -> markdown). No wiki logic here.
  * Idempotent: already-converted files are skipped, so you can re-run safely.
  * Configurable: reads defaults from `config.toml` when present, but works
    fine without it (sensible built-in defaults).
  * Zero forced dependencies: only `pymupdf4llm` (pip) and `pandoc` (system)
    are needed for the conversions you actually use.

USAGE
-----
  python conv2md.py                       # uses config.toml paths (default)
  python conv2md.py --input backup --output raw
  python conv2md.py --input backup --output raw --ocr   # note scanned PDFs

Dependencies:
  pip install pymupdf4llm
  pandoc  (https://pandoc.org/installing.html)
"""

from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import subprocess
import sys
from pathlib import Path

_repo_root = Path(__file__).resolve().parent.parent
if str(_repo_root) not in sys.path:
    sys.path.insert(0, str(_repo_root))

from okf_common import resolve_dir, resolve_path
from ingest_queue import init_db, enqueue_file, update_status
from src.backend.wikiforge.core.config import get_project_config
from src.backend.wikiforge.core.exceptions import WikiForgeError, ConfigError, ConversionError, IngestionError
from src.backend.wikiforge.core.script_schema import check_and_handle_json_schema
from src.backend.wikiforge.ingest.quality_report import (
    WARNING_FLAGS,
    build_report,
    decode_source,
    inspect_conversion,
    write_report,
)
from src.backend.wikiforge.state_root import HEALTH_INGEST_REPORT, canonical_path

# --- Supported formats ------------------------------------------------------

# Formats handled by an external converter (pandoc).
PANDOC_EXTS = {".docx", ".epub"}
# PDF handled by pymupdf4llm.
PDF_EXTS = {".pdf"}
# Plain-text formats that only need to be copied into `raw/`.
PASSTHROUGH_EXTS = {".md", ".markdown", ".txt", ".text"}
SUPPORTED_EXTS = PANDOC_EXTS | PDF_EXTS | PASSTHROUGH_EXTS

# ---------------------------------------------------------------------------
# Configuration helpers
# ---------------------------------------------------------------------------


def load_config() -> dict:
    """
    Load `config.toml` using centralized `get_project_config()`.

    Returns a dict with a `paths` key holding source/raw/wiki/output folder
    names and conversion settings.
    """
    return get_project_config()


# ---------------------------------------------------------------------------
# Conversion backends
# ---------------------------------------------------------------------------


def check_pandoc() -> bool:
    """Return True if the `pandoc` binary is on the PATH, else warn and return False."""
    if shutil.which("pandoc") is None:
        print(
            "WARNING: pandoc not found in PATH. Install it from "
            "https://pandoc.org/installing.html to convert .docx and .epub files.",
            file=sys.stderr,
        )
        return False
    return True


def convert_pdf(path: Path, out_path: Path, use_ocr: bool) -> None:
    """Convert a PDF to Markdown using pymupdf4llm."""
    import pymupdf4llm  # imported lazily so the dep is only needed for PDFs

    if use_ocr:
        # pymupdf4llm does not perform OCR by itself; this flag only documents
        # the intent. Scanned PDFs without a text layer may yield empty output.
        print(
            f"  [note] {path.name}: OCR requested, but pymupdf4llm extracts the "
            "native text layer. For scans, run an OCR step (e.g. Tesseract) first."
        )
    # `to_markdown` returns a string by default, but may return a list of chunk
    # dicts; normalize both cases so the writer always receives text.
    md = pymupdf4llm.to_markdown(str(path))
    if isinstance(md, list):
        md = "\n\n".join(chunk.get("text", "") for chunk in md)
    out_path.write_text(md, encoding="utf-8")


def convert_with_pandoc(path: Path, out_path: Path, from_format: str) -> None:
    """Convert a document to Markdown using the `pandoc` CLI."""
    subprocess.run(
        ["pandoc", str(path), "-f", from_format, "-t", "markdown", "-o", str(out_path)],
        check=True,
        capture_output=True,
        text=True,
    )


def copy_passthrough(path: Path, out_path: Path) -> None:
    """Copy a plain-text / markdown source straight into `raw/`."""
    text, _, _ = decode_source(path)
    out_path.write_text(text, encoding="utf-8")


# ---------------------------------------------------------------------------
# Idempotency & Queue Helpers
# ---------------------------------------------------------------------------


def target_path(output_dir: Path, stem: str, digest: str = "") -> Path:
    if digest:
        return output_dir / f"{stem}__{digest[:8]}.md"
    return output_dir / f"{stem}.md"


# ---------------------------------------------------------------------------
# Main processing loop
# ---------------------------------------------------------------------------


def process_folder(
    input_dir: Path,
    output_dir: Path,
    use_ocr: bool,
    quiet: bool = False,
    repo_root: Path | None = None,
) -> tuple[int, int, int, dict]:
    """Walk `input_dir`, convert every supported file into `output_dir` using unified SQLite queue."""
    output_dir.mkdir(parents=True, exist_ok=True)
    pandoc_ok = check_pandoc()
    db_conn = init_db()
    records = []

    files = sorted(
        p for p in input_dir.rglob("*") if p.suffix.lower() in SUPPORTED_EXTS
    )
    if not files:
        if not quiet:
            print(f"No PDF/EPUB/DOCX/MD/TXT files found in {input_dir}", file=sys.stderr)
        report = build_report(records, {"ok": 0, "skipped": 0, "duplicates": 0, "failed": 0})
        write_report(repo_root or _repo_root, report)
        return 0, 0, 0, report

    ok, skipped, failed, duplicates = 0, 0, 0, 0
    for f in files:
        ext = f.suffix.lower()
        base_path = target_path(output_dir, f.stem)
        queue_item = enqueue_file(f, conn=db_conn)
        digest = str(queue_item.get("sha256_hash") or "")
        versioned_path = target_path(output_dir, f.stem, digest) if digest else base_path
        existing_path = next(
            (candidate for candidate in (base_path, versioned_path) if candidate.exists()),
            None,
        )

        if queue_item["status"] == "completed" and existing_path is not None:
            if not quiet:
                print(f"Skip (already converted/cached in queue): {f.name}", file=sys.stderr)
            skipped += 1
            records.append(inspect_conversion(f, existing_path, "cache", "skipped", digest))
            continue

        if queue_item["status"] == "duplicate":
            duplicates += 1
            skipped += 1
            record = inspect_conversion(f, existing_path or base_path, "dedupe", "duplicate", digest)
            records.append(record)
            if not quiet:
                print(f"Skip (duplicate of {queue_item.get('near_duplicate_of')}): {f.name}", file=sys.stderr)
            continue

        out_path = base_path if existing_path is None else versioned_path
        if out_path.exists():
            skipped += 1
            continue

        file_key = str(f.resolve())
        update_status(file_key, "processing", conn=db_conn)

        if not quiet:
            print(f"Convert: {f.name} -> {out_path.name}", file=sys.stderr)
        backend = "pymupdf4llm" if ext in PDF_EXTS else "pandoc" if ext in PANDOC_EXTS else "copy"
        try:
            if ext in PDF_EXTS:
                convert_pdf(f, out_path, use_ocr=use_ocr)
            elif ext in PANDOC_EXTS:
                if not pandoc_ok:
                    raise ConversionError(
                        "pandoc is required for .docx/.epub but is not installed"
                    )
                convert_with_pandoc(f, out_path, from_format=ext.lstrip("."))
            elif ext in PASSTHROUGH_EXTS:
                copy_passthrough(f, out_path)

            update_status(file_key, "completed", conn=db_conn)
            ok += 1
            record = inspect_conversion(f, out_path, backend, "converted", digest)
            records.append(record)
            for flag in record.risk_flags:
                if flag in WARNING_FLAGS:
                    print(f"  WARNING on {f.name}: {flag}", file=sys.stderr)
        except subprocess.CalledProcessError as exc:
            err_msg = exc.stderr or str(exc)
            update_status(file_key, "failed", error=err_msg, conn=db_conn)
            print(f"  ERROR (pandoc) on {f.name}: {err_msg}", file=sys.stderr)
            failed += 1
        except (RuntimeError, OSError, ValueError, WikiForgeError) as exc:
            update_status(file_key, "failed", error=str(exc), conn=db_conn)
            print(f"  ERROR on {f.name}: {exc}", file=sys.stderr)
            failed += 1

    report = build_report(records, {"ok": ok, "skipped": skipped, "duplicates": duplicates, "failed": failed})
    report_path = write_report(repo_root or _repo_root, report)
    if not quiet:
        print(
            f"\nDone: {ok} converted, {skipped} skipped (already present), "
            f"{failed} failed, {report['summary']['warnings']} warnings. Report: {report_path}",
            file=sys.stderr
        )
    return ok, skipped, failed, report


def main() -> None:
    """Parse CLI arguments (falling back to config.toml) and run the conversion."""
    check_and_handle_json_schema("conv2md")
    cfg = load_config()
    paths = cfg.get("paths", {})
    conv = cfg.get("conversion", {})

    parser = argparse.ArgumentParser(
        description="Convert PDF/EPUB/DOCX/MD/TXT sources into Markdown for an LLM Wiki."
    )
    parser.add_argument(
        "--input",
        default=paths.get("sources", "backup"),
        help="Source folder with original documents (recursive). Default: backup",
    )
    parser.add_argument(
        "--output",
        default=paths.get("raw", "raw"),
        help="Destination folder for Markdown. Default: raw",
    )
    parser.add_argument(
        "--ocr",
        action="store_true",
        default=bool(conv.get("ocr", False)),
        help="Note scanned PDFs (real OCR needs a separate step, see README).",
    )
    parser.add_argument(
        "--json",
        action="store_true",
        help="Output result as JSON object on stdout.",
    )
    args = parser.parse_args()

    input_dir = resolve_dir(args.input, default=str(paths.get("sources", "backup")))
    if not input_dir.is_dir():
        msg = f"Invalid input folder: {input_dir}"
        if args.json:
            print(json.dumps({"status": "error", "message": msg}))
        else:
            print(msg, file=sys.stderr)
        sys.exit(1)

    output_dir = resolve_dir(args.output, default=str(paths.get("raw", "raw")))
    result = process_folder(
        input_dir,
        output_dir,
        args.ocr,
        quiet=args.json,
        repo_root=_repo_root,
    )
    report_path = canonical_path(_repo_root, HEALTH_INGEST_REPORT)
    if args.json:
        print(json.dumps({
            "status": "success",
            "ok": result[0],
            "skipped": result[1],
            "failed": result[2],
            "warnings": result[3]["summary"]["warnings"],
            "duplicates": result[3]["summary"]["duplicates"],
            "report": str(report_path),
            "output_dir": str(output_dir),
        }))


if __name__ == "__main__":
    main()
