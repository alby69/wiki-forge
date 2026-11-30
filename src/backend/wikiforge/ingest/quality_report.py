from __future__ import annotations

import hashlib
import json
import re
import time
from dataclasses import dataclass, asdict
from pathlib import Path
from typing import Any
from zipfile import BadZipFile, ZipFile

from src.backend.wikiforge.state_root import HEALTH_INGEST_REPORT, canonical_path

LOSS_FLAGS = {"empty_text", "lost_tables", "lost_images", "metadata_lost"}
WARNING_FLAGS = LOSS_FLAGS | {"encoding_fallback", "encoding_issues", "unknown_language", "duplicate"}

STOPWORDS = {
    "it": {"il", "lo", "la", "gli", "le", "di", "a", "da", "in", "con", "per", "che", "e", "non", "questo", "questa"},
    "en": {"the", "of", "and", "to", "in", "a", "is", "that", "for", "with", "this", "from", "are", "not"},
    "fr": {"le", "la", "les", "de", "des", "du", "et", "est", "dans", "pour", "avec", "ce", "cette", "un", "une"},
    "es": {"el", "la", "los", "las", "de", "del", "y", "en", "un", "una", "con", "para", "por", "que", "es"},
    "de": {"der", "die", "das", "und", "in", "im", "mit", "für", "auf", "ist", "nicht", "ein", "eine", "den"},
}

PDF_EXTS = {".pdf"}
PANDOC_EXTS = {".docx", ".epub"}
PASSTHROUGH_EXTS = {".md", ".markdown", ".txt", ".text"}


@dataclass
class FileQualityRecord:
    source: str
    output: str
    backend: str
    status: str
    sha256: str
    output_sha256: str
    encoding: str
    language: str
    pages_without_text: int
    source_tables: int
    output_tables: int
    source_images: int
    output_images: int
    missing_metadata: bool
    risk_flags: list[str]

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def decode_source(path: Path) -> tuple[str, str, int]:
    data = path.read_bytes()
    if data.startswith((b"\xff\xfe", b"\xfe\xff")):
        candidates = ["utf-16"]
    else:
        candidates = ["utf-8-sig", "utf-8", "latin-1"]
    last_error: UnicodeDecodeError | None = None
    for encoding in candidates:
        try:
            text = data.decode(encoding)
            return text, encoding, text.count("\ufffd")
        except UnicodeDecodeError as exc:
            last_error = exc
    if last_error is not None:
        raise last_error
    return "", "unknown", 0


def detect_language(text: str) -> str:
    words = re.findall(r"[a-zA-ZÀ-ÿ]+", text.lower())
    scores = {lang: sum(1 for word in words if word in stopwords) for lang, stopwords in STOPWORDS.items()}
    best = max(scores, key=lambda lang: scores[lang])
    if scores[best] == 0 and len(text) > 80:
        return "unknown"
    return best if scores[best] > 0 else "unknown"


def count_markdown_tables(text: str) -> int:
    count = 0
    in_table = False
    for line in text.splitlines():
        stripped = line.strip()
        is_table = stripped.startswith("|") and stripped.endswith("|") and stripped.count("|") >= 2
        if is_table and not in_table:
            count += 1
        in_table = is_table
    return count


def count_markdown_images(text: str) -> int:
    return len(re.findall(r"!\[[^\]]*\]\([^)]+\)", text))


def source_artifacts(path: Path) -> tuple[int, int, int]:
    ext = path.suffix.lower()
    if ext not in PDF_EXTS | PANDOC_EXTS:
        text, _, _ = decode_source(path)
        return count_markdown_tables(text), count_markdown_images(text), 0

    if ext in PANDOC_EXTS:
        try:
            with ZipFile(path) as archive:
                names = archive.namelist()
                media = sum(
                    1
                    for name in names
                    if name.startswith("word/media/")
                    or name.startswith("media/")
                    or "/images/" in name
                    or name.startswith("images/")
                )
                tables = 0
                if ext == ".docx" and "word/document.xml" in names:
                    xml = archive.read("word/document.xml").decode("utf-8", errors="ignore")
                    tables = len(re.findall(r"<w:tbl\b", xml))
                elif ext == ".epub":
                    for name in names:
                        if name.lower().endswith((".html", ".xhtml", ".htm")):
                            html = archive.read(name).decode("utf-8", errors="ignore")
                            tables += len(re.findall(r"<table\b", html, re.IGNORECASE))
                return tables, media, 0
        except (OSError, BadZipFile, ValueError):
            return 0, 0, 0

    try:
        import fitz
    except ImportError:
        return 0, 0, 0
    try:
        document = fitz.open(str(path))
        empty_pages = 0
        images = 0
        tables = 0
        for page in document:
            if not page.get_text("text").strip():
                empty_pages += 1
            images += len(page.get_images(full=True))
            finder = getattr(page, "find_tables", None)
            if finder is not None:
                tables += len(finder().tables)
        document.close()
        return tables, images, empty_pages
    except (AttributeError, OSError, RuntimeError, ValueError):
        return 0, 0, 0


def missing_metadata(text: str, path: Path) -> bool:
    head = "\n".join(text.splitlines()[:20])
    if re.search(r"(?m)^title\s*:", head) and re.search(r"(?m)^type\s*:", head):
        return False
    return path.suffix.lower() not in {".txt", ".text"} or bool(re.match(r"^---\s*$", text))


def inspect_conversion(
    source: Path,
    output: Path,
    backend: str,
    status: str,
    source_sha256: str,
) -> FileQualityRecord:
    text, encoding, replacement_chars = decode_source(output) if output.is_file() else ("", "unknown", 0)
    if source.suffix.lower() in PASSTHROUGH_EXTS and source.is_file():
        source_text, source_encoding, source_replacement_chars = decode_source(source)
        encoding = source_encoding
        replacement_chars = max(replacement_chars, source_replacement_chars)
        if not text:
            text = source_text
    source_tables, source_images, empty_pages = source_artifacts(source)
    if empty_pages == 0 and not text.strip():
        empty_pages = 1
    language = detect_language(text)
    output_tables = count_markdown_tables(text)
    output_images = count_markdown_images(text)
    flags: list[str] = []
    if status == "duplicate":
        flags.append("duplicate")
    if empty_pages:
        flags.append("empty_text")
    if source_tables > output_tables:
        flags.append("lost_tables")
    if source_images > output_images:
        flags.append("lost_images")
    missing = missing_metadata(text, source)
    if missing:
        flags.append("metadata_lost")
    if encoding not in {"utf-8", "utf-8-sig"}:
        flags.append("encoding_fallback")
    if replacement_chars:
        flags.append("encoding_issues")
    if language == "unknown" and len(text) > 80:
        flags.append("unknown_language")
    return FileQualityRecord(
        source=str(source),
        output=str(output),
        backend=backend,
        status=status,
        sha256=source_sha256,
        output_sha256=hashlib.sha256(output.read_bytes()).hexdigest() if output.is_file() else "",
        encoding=encoding,
        language=language,
        pages_without_text=empty_pages,
        source_tables=source_tables,
        output_tables=output_tables,
        source_images=source_images,
        output_images=output_images,
        missing_metadata=missing,
        risk_flags=flags,
    )


def build_report(records: list[FileQualityRecord], counts: dict[str, int]) -> dict[str, Any]:
    rows = [record.to_dict() for record in records]
    losses = sum(1 for row in rows if any(flag in LOSS_FLAGS for flag in row["risk_flags"]))
    warnings = sum(1 for row in rows if row["risk_flags"])
    return {
        "status": "success",
        "generated_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "summary": {
            "files": len(records),
            "converted": counts.get("ok", 0),
            "skipped": counts.get("skipped", 0),
            "duplicates": counts.get("duplicates", 0),
            "failed": counts.get("failed", 0),
            "losses": losses,
            "warnings": warnings,
        },
        "files": rows,
    }


def write_report(repo_root: Path, report: dict[str, Any]) -> Path:
    path = canonical_path(repo_root, HEALTH_INGEST_REPORT)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    return path


def read_report(repo_root: Path) -> dict[str, Any]:
    path = canonical_path(repo_root, HEALTH_INGEST_REPORT)
    if not path.is_file():
        return {"available": False, "summary": {"files": 0, "losses": 0, "warnings": 0, "duplicates": 0}}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {"available": False, "summary": {"files": 0, "losses": 0, "warnings": 0, "duplicates": 0}}
    if not isinstance(data, dict):
        return {"available": False, "summary": {"files": 0, "losses": 0, "warnings": 0, "duplicates": 0}}
    summary = data.get("summary", {})
    if not isinstance(summary, dict):
        summary = {}
    return {"available": True, "summary": summary}
