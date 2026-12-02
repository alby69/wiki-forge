"""Obsidian vault compatibility tests for the static exporter.

A realistic vault mixes frontmatter (scalars, lists, nested maps, dates),
Obsidian wikilinks (aliases, headings, block refs), embeds, tags, and
attachments. The exporter must not lose frontmatter or wikilinks and must only
export `status: stable` notes.
"""

from __future__ import annotations

import json

from scripts import export_static_site

OBSIDIAN_NOTE = """---
title: Appunto Obsidian
status: stable
tags: [progetto, ricerca/arcipelago]
aliases: [appunto, nota arcipelago]
cssclasses: [wide]
cssclass: noyaml
published: true
date: 2026-12-02
reviewed: 2026-12-02T09:00:00Z
nested:
  key: value
  list:
    - a
    - b
---

# Appunto Obsidian

## Sezione

[[Capitolo Uno]]
[[Capitolo Uno|alias del capitolo]]
[[Capitolo Uno#Sottosezione]]
[[Capitolo Uno#^block-id]]
[[sottocartella/Nota annidata]]
[[Nota inesistente]]
[[Appunto Obsidian|self]]

![[immagine.png]]
![[Capitolo Uno]]

#tag-inline e [link esterno](https://example.com).

```python
[[non è un wikilink in codice]]
```
"""

CHAPTER_ONE = """---
title: Capitolo Uno
status: stable
tags:
  - capitolo
---

# Capitolo Uno

## Sottosezione

Contenuto. ^block-id
"""

NESTED = """---
title: Nota annidata
status: stable
---

[[Appunto Obsidian]]
"""

DRAFT = """---
title: Bozza
status: draft
---

[[Capitolo Uno]]
"""


def _vault(tmp_path):
    wiki = tmp_path / "wiki"
    (wiki / "sottocartella").mkdir(parents=True)
    (wiki / "appunto.md").write_text(OBSIDIAN_NOTE, encoding="utf-8")
    (wiki / "capitolo-uno.md").write_text(CHAPTER_ONE, encoding="utf-8")
    (wiki / "sottocartella" / "nota-annidata.md").write_text(NESTED, encoding="utf-8")
    (wiki / "bozza.md").write_text(DRAFT, encoding="utf-8")
    return wiki


def test_obsidian_vault_frontmatter_and_wikilinks_are_preserved(tmp_path):
    wiki = _vault(tmp_path)
    original_bytes = {path.name: path.read_bytes() for path in wiki.rglob("*.md")}
    out = tmp_path / "site"

    index = export_static_site.export_site(wiki, out)

    # Only stable notes are exported; drafts never leak.
    exported = set(index["exported"])
    assert exported == {"appunto.md", "capitolo-uno.md", "sottocartella/nota-annidata.md"}
    assert "bozza.md" in index["skipped"]

    # Verbatim Markdown copy: frontmatter + wikilinks byte-identical.
    assert (out / "appunto.md").read_bytes() == original_bytes["appunto.md"]
    assert (out / "capitolo-uno.md").read_bytes() == original_bytes["capitolo-uno.md"]
    assert (out / "sottocartella" / "nota-annidata.md").read_bytes() == original_bytes["nota-annidata.md"]
    assert index["obsidian"]["frontmatter_preserved"] is True
    assert index["obsidian"]["wikilinks_preserved"] is True

    # Frontmatter retained in the generated HTML too.
    html = (out / "notes" / "appunto.html").read_text(encoding="utf-8")
    assert "progetto" in html
    assert "nested" in html


def test_obsidian_wikilinks_resolve_and_graph_is_built(tmp_path):
    wiki = _vault(tmp_path)
    out = tmp_path / "site"
    export_static_site.export_site(wiki, out)

    graph = json.loads((out / "graph.json").read_text(encoding="utf-8"))
    ids = {node["id"] for node in graph["nodes"]}
    assert ids == {"appunto", "capitolo-uno", "sottocartella/nota-annidata"}
    pairs = {(link["source"], link["target"]) for link in graph["links"]}
    # alias / heading / block-ref forms all resolve to the same target.
    assert ("appunto", "capitolo-uno") in pairs
    assert ("appunto", "sottocartella/nota-annidata") in pairs
    assert ("sottocartella/nota-annidata", "appunto") in pairs
    # missing targets are not graph edges and self-links are dropped.
    assert ("appunto", "appunto") not in pairs

    html = (out / "notes" / "appunto.html").read_text(encoding="utf-8")
    assert 'class="wikilink missing"' in html  # [[Nota inesistente]]
    assert "capitolo-uno.html" in html
