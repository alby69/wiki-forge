"""Tests for the shared bibliography import/normalisation helpers."""

from __future__ import annotations

import json

from scripts import bibliography as bib


def test_parse_bibtex_extracts_fields_and_accents():
    text = r"""
@article{Do2024,
  title = {Una ricerca {importante}},
  author = {Doe, John and Smith, Jane},
  journal = {Journal of Tests},
  year = 2024,
  volume = 3,
  pages = {10--20},
  doi = {10.1000/test},
}
"""
    entries = bib.normalise_entries(bib.parse_bibtex(text))
    assert len(entries) == 1
    entry = entries[0]
    assert entry.cite_key == "Do2024"
    assert entry.title == "Una ricerca importante"
    assert entry.csl["author"] == [
        {"family": "Doe", "given": "John"},
        {"family": "Smith", "given": "Jane"},
    ]
    assert entry.csl["issued"] == {"date-parts": [[2024]]}
    assert entry.csl["container-title"] == "Journal of Tests"
    assert entry.csl["DOI"] == "10.1000/test"
    rendered = bib.format_bibliography_entry(entry)
    assert "Doe, J., & Smith, J." in rendered
    assert "(2024)." in rendered


def test_parse_bibtex_string_macro_and_braces():
    text = '@book{key1, title = "Proceedings", publisher = CONF, year = 2020} @string{CONF = {Springer}}'
    entries = bib.normalise_entries(bib.parse_bibtex(text))
    assert entries[0].csl["publisher"] == "Springer"


def test_zotero_json_creators_and_stable_keys(tmp_path):
    data = [
        {
            "key": "ABCD1234",
            "version": 3,
            "data": {
                "itemType": "journalArticle",
                "title": "Zotero Study",
                "creators": [
                    {"creatorType": "author", "firstName": "Ada", "lastName": "Lovelace"},
                    {"creatorType": "editor", "name": "Academy"},
                ],
                "publicationTitle": "Journal of Testing",
                "date": "2025-04-12",
                "DOI": "10.1234/zotero",
            },
        }
    ]
    path = tmp_path / "zotero.json"
    path.write_text(json.dumps(data), encoding="utf-8")
    entries = bib.load_bibliography(path, "auto")
    assert len(entries) == 1
    entry = entries[0]
    assert entry.cite_key == "ABCD1234"
    assert entry.csl["type"] == "article-journal"
    assert entry.csl["author"] == [{"family": "Lovelace", "given": "Ada"}]
    assert entry.csl["editor"] == [{"literal": "Academy"}]
    assert entry.csl["issued"] == {"date-parts": [[2025, 4, 12]]}
    out = tmp_path / "csl.json"
    bib.write_csl_json(entries, out)
    assert json.loads(out.read_text(encoding="utf-8"))[0]["id"] == "ABCD1234"


def test_csl_json_generated_key_when_missing(tmp_path):
    data = [
        {
            "type": "book",
            "title": "The Cognitive Architecture",
            "author": [{"family": "Barnard", "given": "Chris"}],
            "issued": {"date-parts": [[2021]]},
        },
        {
            "type": "book",
            "title": "The Cognitive Architecture",
            "author": [{"family": "Barnard", "given": "Chris"}],
            "issued": {"date-parts": [[2021]]},
        },
    ]
    path = tmp_path / "refs.json"
    path.write_text(json.dumps(data), encoding="utf-8")
    entries = bib.load_bibliography(path, "csl-json")
    assert [entry.cite_key for entry in entries] == ["barnard2021cognitive", "barnard2021cognitive-2"]


def test_resolve_citations_handles_groups_unknown_and_code_fences():
    entries = bib.normalise_entries(
        [
            {"id": "doe2020", "type": "book", "title": "Book", "author": [{"family": "Doe", "given": "J"}], "issued": {"date-parts": [[2020]]}},
            {"id": "roe2021", "type": "book", "title": "Other", "author": [{"family": "Roe", "given": "A"}], "issued": {"date-parts": [[2021]]}},
        ]
    )
    text = "See [@doe2020; @roe2021, p. 4].\n\n`@[doe2020]`\n\nMissing [@ghost].\n"
    resolved, missing = bib.resolve_citations(text, entries)
    assert missing == ["ghost"]
    assert "(Doe, 2020; Roe, 2021, p. 4)" in resolved
    assert "`@[doe2020]`" in resolved
    assert "[@ghost]" in resolved


def test_search_normalisation_strips_accents():
    assert bib.normalise_text_for_search("Perché è così?") == "perche e cosi?"
