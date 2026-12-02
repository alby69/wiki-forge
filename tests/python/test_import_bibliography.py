"""Tests for bibliography import script."""

from __future__ import annotations

import json

from scripts import import_bibliography


def test_import_bibtex_to_wiki_note(tmp_path, capsys):
    bib = tmp_path / "refs.bib"
    bib.write_text(
        '@article{doe2024,title={Test},author={Doe, John},journal={J},year=2024}',
        encoding="utf-8",
    )
    output = tmp_path / "bibliography.md"

    import sys

    old_argv = sys.argv
    sys.argv = ["import_bibliography.py", str(bib), "--output", str(output)]
    try:
        rc = import_bibliography.main()
    finally:
        sys.argv = old_argv
    assert rc == 0
    captured = capsys.readouterr()
    assert "Imported 1 entries" in captured.out
    text = output.read_text(encoding="utf-8")
    assert "bibliography: true" in text
    assert "doe2024" in text
    assert "Doe, J. (2024)." in text


def test_import_zotero_json_auto_detect_and_csl_sidecar(tmp_path):
    import sys

    zotero = tmp_path / "zotero.json"
    zotero.write_text(
        json.dumps(
            [
                {
                    "key": "ZK1",
                    "data": {
                        "itemType": "book",
                        "title": "Zotero Book",
                        "creators": [{"creatorType": "author", "firstName": "Zoe", "lastName": "Zeta"}],
                        "date": "2023",
                    },
                }
            ]
        ),
        encoding="utf-8",
    )
    output = tmp_path / "bibliography.md"
    sidecar = tmp_path / "refs.json"
    old_argv = sys.argv
    sys.argv = [
        "import_bibliography.py",
        str(zotero),
        "--output",
        str(output),
        "--bibliography-json",
        str(sidecar),
        "--json",
    ]
    try:
        rc = import_bibliography.main()
    finally:
        sys.argv = old_argv
    assert rc == 0
    note = output.read_text(encoding="utf-8")
    assert "ZK1" in note
    payload = json.loads(sidecar.read_text(encoding="utf-8"))
    assert payload[0]["id"] == "ZK1"
    assert payload[0]["type"] == "book"


def test_import_invalid_file_returns_error(tmp_path, capsys):
    import sys

    missing = tmp_path / "missing.bib"
    old_argv = sys.argv
    sys.argv = ["import_bibliography.py", str(missing)]
    try:
        rc = import_bibliography.main()
    finally:
        sys.argv = old_argv
    assert rc == 1
    captured = capsys.readouterr()
    assert "does not exist" in captured.out
