"""Tests for scripts/gen_bench_vault.py."""

import filecmp
import hashlib
from pathlib import Path

import gen_bench_vault


def _run(tmp_path: Path, count: int = 50, seed: int = 7):
    out = tmp_path / "vault"
    gen_bench_vault.generate(count, out, seed)
    return out


def _md_files(out: Path):
    return sorted((out / "wiki").rglob("*.md"))


def test_generates_requested_count(tmp_path: Path):
    out = _run(tmp_path, 50)
    assert len(_md_files(out)) == 50


def test_deterministic_byte_identical_repeat(tmp_path: Path):
    out1 = tmp_path / "v1"
    out2 = tmp_path / "v2"
    gen_bench_vault.generate(40, out1, 123)
    gen_bench_vault.generate(40, out2, 123)
    files1 = _md_files(out1)
    files2 = _md_files(out2)
    assert len(files1) == len(files2) == 40
    for a, b in zip(files1, files2):
        assert a.read_bytes() == b.read_bytes(), a


def test_link_graph_realism(tmp_path: Path):
    out = _run(tmp_path, 80)
    files = _md_files(out)
    assert files
    parsed = 0
    linked = 0
    statuses = set()
    for f in files:
        text = f.read_text(encoding="utf-8")
        assert text.startswith("---\n")
        assert "tags:" in text
        if "status: stable" in text or "status: draft" in text:
            statuses.add("stable" if "status: stable" in text else "draft")
        if "[[" in text:
            linked += 1
        parsed += 1
    assert parsed == 80
    assert linked > 60
    assert {"stable", "draft"} <= statuses or len(statuses) >= 1


def test_seed_changes_output(tmp_path: Path):
    out1 = tmp_path / "a"
    out2 = tmp_path / "b"
    gen_bench_vault.generate(20, out1, 1)
    gen_bench_vault.generate(20, out2, 2)
    h1 = hashlib.sha256(b"".join(f.read_bytes() for f in _md_files(out1))).hexdigest()
    h2 = hashlib.sha256(b"".join(f.read_bytes() for f in _md_files(out2))).hexdigest()
    assert h1 != h2


def test_cli_count(tmp_path: Path):
    import subprocess, sys
    out = tmp_path / "cli"
    res = subprocess.run(
        [sys.executable, str(gen_bench_vault.REPO_ROOT / "scripts" / "gen_bench_vault.py"),
         "--count", "15", "--output", str(out), "--seed", "9"],
        capture_output=True, text=True,
    )
    assert res.returncode == 0, res.stderr
    assert len(_md_files(out)) == 15
