"""Tests for the Pandoc PDF exporter, including citeproc auto-detection."""

from __future__ import annotations

import json
import shutil

import pytest

from scripts import export_thesis_pdf

pytestmark = pytest.mark.skipif(shutil.which("pandoc") is None, reason="pandoc not installed")


def test_auto_citeproc_only_with_markers_and_bibliography(tmp_path):
    md = tmp_path / "thesis.md"
    md.write_text("Already resolved (Doe, 2024).\n", encoding="utf-8")
    assert export_thesis_pdf._auto_citeproc(md, tmp_path / "refs.json", None) is False

    md.write_text("[@doe2024]\n", encoding="utf-8")
    assert export_thesis_pdf._auto_citeproc(md, tmp_path / "refs.json", None) is False
    assert export_thesis_pdf._auto_citeproc(md, tmp_path / "refs.json", True) is True
    assert export_thesis_pdf._auto_citeproc(md, None, None) is False


@pytest.mark.skipif(shutil.which("xelatex") is None, reason="xelatex not installed")
def test_export_pdf_with_citeproc(tmp_path):
    md = tmp_path / "thesis.md"
    md.write_text("# Test\n\nSee [@doe2024].\n", encoding="utf-8")
    refs = tmp_path / "thesis_bibliography.json"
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
    out = tmp_path / "thesis.pdf"

    ok = export_thesis_pdf.export_pdf(md, out, toc=False, title="Test")
    assert ok is True
    assert out.read_bytes()[:5] == b"%PDF-"
