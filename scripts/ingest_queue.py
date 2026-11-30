#!/usr/bin/env python3
"""
ingest_queue.py — Persistent Ingestion Queue Engine for Wiki-Forge.

Provides disk-backed queue management with SQLite, automatic crash recovery,
retry logic (max 3 attempts), status tracking, and JSON output formatting.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import sqlite3
import sys
from collections import Counter
from pathlib import Path


DB_DIR = Path(".wiki-forge")
DB_PATH = DB_DIR / "ingest_queue.db"


TEXT_EXTS = {".md", ".markdown", ".txt", ".text"}


def default_db_path() -> Path:
    override = os.environ.get("WIKIFORGE_PYTHON_STATE_ROOT")
    if override:
        return Path(override) / "ingest_queue.db"
    return DB_PATH


def init_db(db_path: Path | None = None) -> sqlite3.Connection:
    db_path = db_path or default_db_path()
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path))
    conn.row_factory = sqlite3.Row
    with conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS queue_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                file_path TEXT UNIQUE NOT NULL,
                status TEXT NOT NULL DEFAULT 'pending',
                attempts INTEGER NOT NULL DEFAULT 0,
                max_attempts INTEGER NOT NULL DEFAULT 3,
                error_message TEXT,
                sha256_hash TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        """)
        columns = {row["name"] for row in conn.execute("PRAGMA table_info(queue_items)")}
        if "content_sha256" not in columns:
            conn.execute("ALTER TABLE queue_items ADD COLUMN content_sha256 TEXT")
        if "simhash" not in columns:
            conn.execute("ALTER TABLE queue_items ADD COLUMN simhash TEXT")
        if "near_duplicate_of" not in columns:
            conn.execute("ALTER TABLE queue_items ADD COLUMN near_duplicate_of TEXT")
    return conn


def compute_sha256(path: Path) -> str:
    hasher = hashlib.sha256()
    with path.open("rb") as f:
        while chunk := f.read(65536):
            hasher.update(chunk)
    return hasher.hexdigest()


def compute_simhash(text: str) -> int:
    tokens = re.findall(r"\w+", text.lower())
    counts = Counter(tokens)
    bits = [0] * 64
    for token, count in counts.items():
        digest = int.from_bytes(hashlib.sha256(token.encode("utf-8")).digest()[:8], "big")
        for index in range(64):
            bits[index] += count if (digest >> index) & 1 else -count
    value = 0
    for index, weight in enumerate(bits):
        if weight > 0:
            value |= 1 << index
    return value


def hamming_distance(left: int, right: int) -> int:
    return (left ^ right).bit_count()


def encode_simhash(value: int | None) -> str | None:
    return None if value is None else format(value, "016x")


def decode_simhash(value: object) -> int | None:
    if value is None:
        return None
    text = str(value)
    try:
        return int(text, 16) if len(text) == 16 and all(char in "0123456789abcdef" for char in text) else int(text)
    except ValueError:
        return None


def extract_text(file_path: Path) -> str:
    if file_path.suffix.lower() not in TEXT_EXTS or not file_path.is_file():
        return ""
    return file_path.read_text(encoding="utf-8", errors="ignore")


def enqueue_file(file_path: Path, conn: sqlite3.Connection | None = None) -> dict:
    if conn is None:
        conn = init_db()

    file_str = str(file_path.resolve())
    sha = compute_sha256(file_path) if file_path.exists() else ""
    text = extract_text(file_path)
    simhash = compute_simhash(text) if len(text) >= 200 else None

    existing_row = conn.execute("SELECT * FROM queue_items WHERE file_path = ?", (file_str,)).fetchone()
    if existing_row and existing_row["sha256_hash"] == sha and existing_row["status"] in {"completed", "pending", "processing", "duplicate"}:
        return dict(existing_row)

    with conn:
        if existing_row:
            conn.execute(
                "UPDATE queue_items SET status = 'pending', attempts = 0, sha256_hash = ?, content_sha256 = ?, simhash = ?, near_duplicate_of = NULL, error_message = NULL, updated_at = CURRENT_TIMESTAMP WHERE file_path = ?",
                (sha, sha, encode_simhash(simhash), file_str),
            )
        else:
            conn.execute(
                "INSERT INTO queue_items (file_path, sha256_hash, content_sha256, simhash) VALUES (?, ?, ?, ?)",
                (file_str, sha, sha, encode_simhash(simhash)),
            )

    duplicate_of = ""
    candidates = conn.execute(
        "SELECT file_path, sha256_hash, simhash FROM queue_items WHERE file_path != ? AND (sha256_hash = ? OR simhash IS NOT NULL)",
        (file_str, sha),
    ).fetchall()
    for candidate in candidates:
        if sha and candidate["sha256_hash"] == sha:
            duplicate_of = candidate["file_path"]
            break
        candidate_simhash = decode_simhash(candidate["simhash"])
        if simhash is not None and candidate_simhash is not None:
            if hamming_distance(simhash, candidate_simhash) <= 3:
                duplicate_of = candidate["file_path"]
                break
    if duplicate_of:
        with conn:
            conn.execute(
                "UPDATE queue_items SET status = 'duplicate', near_duplicate_of = ?, updated_at = CURRENT_TIMESTAMP WHERE file_path = ?",
                (duplicate_of, file_str),
            )

    return dict(conn.execute("SELECT * FROM queue_items WHERE file_path = ?", (file_str,)).fetchone())


def get_queue_items(conn: sqlite3.Connection | None = None) -> list[dict]:
    if conn is None:
        conn = init_db()
    cursor = conn.execute("SELECT * FROM queue_items ORDER BY id ASC")
    return [dict(row) for row in cursor.fetchall()]


def update_status(file_path: str, status: str, error: str = "", conn: sqlite3.Connection | None = None) -> None:
    if conn is None:
        conn = init_db()
    with conn:
        if status == "processing":
            conn.execute(
                "UPDATE queue_items SET status = ?, attempts = attempts + 1, updated_at = CURRENT_TIMESTAMP WHERE file_path = ?",
                (status, file_path),
            )
        else:
            conn.execute(
                "UPDATE queue_items SET status = ?, error_message = ?, updated_at = CURRENT_TIMESTAMP WHERE file_path = ?",
                (status, error, file_path),
            )


def reset_failed(conn: sqlite3.Connection | None = None) -> int:
    if conn is None:
        conn = init_db()
    with conn:
        cursor = conn.execute(
            "UPDATE queue_items SET status = 'pending', attempts = 0, error_message = NULL, near_duplicate_of = NULL WHERE status IN ('failed', 'pending') AND attempts < max_attempts"
        )
        return cursor.rowcount


def main() -> None:
    parser = argparse.ArgumentParser(description="Wiki-Forge Ingestion Queue CLI")
    parser.add_argument("action", nargs="?", choices=["list", "enqueue", "reset"], default="list")
    parser.add_argument("--file", help="File path to enqueue")
    parser.add_argument("--json", action="store_true", help="JSON output format")

    args = parser.parse_args()
    conn = init_db()

    if args.action == "enqueue" and args.file:
        res = enqueue_file(Path(args.file), conn)
        if args.json:
            print(json.dumps(res))
        else:
            print(f"Enqueued: {res['file_path']} (Status: {res['status']})")
    elif args.action == "reset":
        cnt = reset_failed(conn)
        if args.json:
            print(json.dumps({"status": "success", "reset_count": cnt}))
        else:
            print(f"Reset {cnt} failed queue items.")
    else:
        items = get_queue_items(conn)
        if args.json:
            print(json.dumps({"items": items}))
        else:
            print(f"Total Queue Items: {len(items)}")
            for it in items:
                print(f"[{it['id']}] {it['status']} (attempts: {it['attempts']}/{it['max_attempts']}) - {it['file_path']}")


if __name__ == "__main__":
    main()
