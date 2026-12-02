"""Tests for the stable-note static site exporter."""

from __future__ import annotations

import json

from scripts import export_static_site


def _wiki(tmp_path):
    wiki = tmp_path / "wiki"
    (wiki / "raw").mkdir(parents=True)
    (wiki / "note-a.md").write_text(
        "---\ntitle: Nota A\nstatus: stable\ntags: [alpha, beta]\n---\n"
        "# Nota A\n\nUn collegamento [[Nota B]] e uno [[missing|testo]].\n",
        encoding="utf-8",
    )
    (wiki / "note-b.md").write_text(
        "---\ntitolo: Nota B\nstatus: stable\n---\n# Nota B\n\nTorna a [[Nota A]].\n",
        encoding="utf-8",
    )
    (wiki / "bozza.md").write_text(
        "---\ntitle: Bozza\nstatus: draft\n---\n# Bozza\n", encoding="utf-8"
    )
    (wiki / "raw" / "secret.md").write_text(
        "---\ntitle: Secret\nstatus: stable\n---\n# Secret\n", encoding="utf-8"
    )
    return wiki


def test_exports_only_stable_notes_and_keeps_markdown_bytes(tmp_path):
    wiki = _wiki(tmp_path)
    out = tmp_path / "site"
    index = export_static_site.export_site(wiki, out)

    assert index["count"] == 2
    assert set(index["exported"]) == {"note-a.md", "note-b.md"}
    assert "bozza.md" in index["skipped"]
    assert "raw/secret.md" in index["skipped"]
    original = (wiki / "note-a.md").read_bytes()
    assert (out / "note-a.md").read_bytes() == original
    assert index["obsidian"] == {
        "frontmatter_preserved": True,
        "wikilinks_preserved": True,
        "wikilink_count": 3,
    }


def test_search_index_and_graph_are_local_and_link_stable_notes(tmp_path):
    wiki = _wiki(tmp_path)
    out = tmp_path / "site"
    export_static_site.export_site(wiki, out, site_title="Il mio wiki")

    search = json.loads((out / "search-index.json").read_text(encoding="utf-8"))
    graph = json.loads((out / "graph.json").read_text(encoding="utf-8"))
    assert search["count"] == 2
    assert search["notes"][0]["href"].startswith("notes/")
    assert any(" collegamento" in note["text"] for note in search["notes"])

    assert {node["id"] for node in graph["nodes"]} == {"note-a", "note-b"}
    assert graph["links"] == [{"source": "note-a", "target": "note-b"}, {"source": "note-b", "target": "note-a"}]

    html = (out / "notes" / "note-a.html").read_text(encoding="utf-8")
    assert 'href="note-b.html"' in html
    assert 'class="wikilink missing"' in html

    index_html = (out / "index.html").read_text(encoding="utf-8")
    assert "static-site.js" in index_html
    assert "Il mio wiki" in index_html
    assert "fetch('graph.json')" in (out / "assets" / "static-site.js").read_text(encoding="utf-8")


def test_wikilinks_are_resolved_by_basename_and_slug(tmp_path):
    wiki = tmp_path / "wiki"
    wiki.mkdir()
    (wiki / "01 Intro.md").write_text(
        "---\nstatus: stable\n---\n[[01 Intro|self]] [[01-intro]]\n",
        encoding="utf-8",
    )
    out = tmp_path / "site"
    export_static_site.export_site(wiki, out)
    graph = json.loads((out / "graph.json").read_text(encoding="utf-8"))
    assert graph["links"] == []
    html = (out / "notes" / "01 Intro.html").read_text(encoding="utf-8")
    assert html.count('class="wikilink"') == 2
