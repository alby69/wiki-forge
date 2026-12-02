"""Tests for the Pandoc DOCX exporter with CSL citations."""

from __future__ import annotations

import json
import shutil
import subprocess
import zipfile

import pytest

from scripts import export_docx

pytestmark = pytest.mark.skipif(shutil.which("pandoc") is None, reason="pandoc not installed")


def _fixtures(tmp_path):
    md = tmp_path / "thesis_compiled.md"
    md.write_text(
        "# Test\n\nSee [@doe2024].\n",
        encoding="utf-8",
    )
    refs = tmp_path / "thesis_compiled_bibliography.json"
    refs.write_text(
        json.dumps(
            [
                {
                    "id": "doe2024",
                    "type": "article-journal",
                    "title": "A Paper",
                    "author": [{"family": "Doe", "given": "John"}],
                    "issued": {"date-parts": [[2024]]},
                }
            ]
        ),
        encoding="utf-8",
    )
    return md


def test_export_docx_with_citeproc(tmp_path):
    md = _fixtures(tmp_path)
    out = tmp_path / "thesis.docx"

    ok = export_docx.export_docx(md, out, toc=False, title="Test")
    assert ok is True
    assert out.read_bytes()[:2] == b"PK"
    with zipfile.ZipFile(out) as archive:
        document = archive.read("word/document.xml").decode("utf-8")
    assert "Doe" in document
    assert "2024" in document


def test_rejects_missing_input(tmp_path, capsys):
    ok = export_docx.export_docx(tmp_path / "missing.md", tmp_path / "out.docx")
    assert ok is False
    assert "does not exist" in capsys.readouterr().err
