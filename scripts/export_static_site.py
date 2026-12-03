#!/usr/bin/env python3
"""Export a static site containing only stable notes (no raw/).

Besides the verbatim Markdown copy (frontmatter and wikilinks preserved), the
exporter writes:

* ``search-index.json`` — local full-text index (no server required)
* ``graph.json`` — stable-note graph built from ``[[wikilinks]]``
* ``index.html`` + ``assets/`` — a dependency-free search/graph UI
* one ``.html`` page per stable note
"""

from __future__ import annotations

import argparse
import datetime as _dt
import html
import json
import posixpath
import re
import shutil
from pathlib import Path
from typing import Any, Iterable
from urllib.parse import quote

try:
    from okf_common import check_json_schema, resolve_dir, resolve_path
except ImportError:  # imported as scripts.export_static_site
    from scripts.okf_common import check_json_schema, resolve_dir, resolve_path

try:  # PyYAML is a declared dependency, but keep a fallback for copied scripts
    import yaml
except Exception:  # pragma: no cover - defensive
    yaml = None

try:
    import frontmatter
except Exception:  # pragma: no cover - defensive
    frontmatter = None

WIKILINK_RE = re.compile(r"!?\[\[([^\]]+)\]\]")
MD_LINK_RE = re.compile(r"\[([^\]]+)\]\(([^)]+)\)")
HEADING_RE = re.compile(r"^(#{1,6})\s+(.*)$")
UL_RE = re.compile(r"^\s*[-*+]\s+(.*)$")
OL_RE = re.compile(r"^\s*\d+[.)]\s+(.*)$")
HR_RE = re.compile(r"^\s*([-*_])\s*(?:\1\s*){2,}$")


def parse_frontmatter(text: str) -> tuple[dict[str, Any], str]:
    if frontmatter is not None:
        try:
            post = frontmatter.loads(text)
            return dict(post.metadata), post.content
        except Exception:
            pass
    match = re.match(r"^---\r?\n(.*?)\r?\n---\r?\n?(.*)$", text, re.S)
    if not match:
        return {}, text
    raw_meta, body = match.group(1), match.group(2)
    if yaml is not None:
        try:
            meta = yaml.safe_load(raw_meta) or {}
            if isinstance(meta, dict):
                return meta, body
        except Exception:
            pass
    meta = {}
    for line in raw_meta.splitlines():
        if ":" in line:
            key, value = line.split(":", 1)
            meta[key.strip()] = value.strip().strip('"').strip("'")
    return meta, body


def is_stable(meta: dict[str, Any]) -> bool:
    status = str(meta.get("status", meta.get("stato", ""))).strip().lower()
    return status == "stable"


def _jsonable(value: Any) -> Any:
    if isinstance(value, dict):
        return {str(key): _jsonable(item) for key, item in value.items()}
    if isinstance(value, (list, tuple, set)):
        return [_jsonable(item) for item in value]
    if isinstance(value, (_dt.date, _dt.datetime)):
        return value.isoformat()
    if isinstance(value, Path):
        return str(value)
    if isinstance(value, (str, int, float, bool)) or value is None:
        return value
    return str(value)


def note_id(rel_path: Path) -> str:
    return rel_path.with_suffix("").as_posix()


def note_href(rel_path: Path) -> str:
    # Note pages live under notes/ so a wiki/index.md cannot overwrite the
    # site's own index.html.
    return (Path("notes") / rel_path.with_suffix(".html")).as_posix()


def _title_for(meta: dict[str, Any], body: str, rel_path: Path) -> str:
    for key in ("title", "titolo"):
        value = meta.get(key)
        if value:
            return str(value).strip()
    match = re.search(r"^#\s+(.+)$", body, re.MULTILINE)
    if match:
        return match.group(1).strip()
    return rel_path.stem.replace("-", " ").replace("_", " ").title()


def _tags_for(meta: dict[str, Any]) -> list[str]:
    raw = meta.get("tags", meta.get("tag", []))
    if isinstance(raw, str):
        raw = [piece.strip() for piece in raw.split(",") if piece.strip()]
    if isinstance(raw, (list, tuple, set)):
        return [str(tag).strip() for tag in raw if str(tag).strip()]
    return []


def _normalise_key(value: str) -> str:
    key = str(value or "").strip()
    key = key.replace("\\", "/")
    while key.startswith("./"):
        key = key[2:]
    key = key.lstrip("/")
    if key.lower().endswith(".md"):
        key = key[:-3]
    return re.sub(r"\s+", " ", key).strip().lower()


def _slug_key(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", _normalise_key(value)).strip("-")


def _wikilink_target(raw: str) -> str:
    target = str(raw).split("|", 1)[0].split("#", 1)[0].strip()
    return target


def _wikilink_label(raw: str) -> str:
    if "|" in raw:
        return raw.split("|", 1)[1].strip()
    return raw.split("#", 1)[0].strip()


def extract_wikilinks(body: str) -> list[str]:
    return [match.group(1) for match in WIKILINK_RE.finditer(body)]


class LinkResolver:
    """Resolve Obsidian-style wikilinks to exported (stable) notes."""

    def __init__(self, notes: Iterable[tuple[Path, dict[str, Any], str]]) -> None:
        self.by_path: dict[str, Path] = {}
        self.by_basename: dict[str, list[Path]] = {}
        self.by_slug: dict[str, list[Path]] = {}
        self.by_title: dict[str, list[Path]] = {}
        for rel_path, meta, body in notes:
            key = _normalise_key(note_id(rel_path))
            self.by_path[key] = rel_path
            self.by_basename.setdefault(key.rsplit("/", 1)[-1], []).append(rel_path)
            self.by_slug.setdefault(_slug_key(note_id(rel_path)), []).append(rel_path)
            title = _normalise_key(_title_for(meta, body, rel_path))
            if title:
                self.by_title.setdefault(title, []).append(rel_path)
        for bucket in (self.by_basename, self.by_slug, self.by_title):
            for values in bucket.values():
                values.sort(key=lambda path: path.as_posix().lower())

    def resolve(self, target: str, current: Path) -> Path | None:
        key = _normalise_key(target)
        if not key:
            return current
        if key in self.by_path:
            return self.by_path[key]
        relative = _normalise_key((current.parent / key).as_posix())
        if relative in self.by_path:
            return self.by_path[relative]
        basename = key.rsplit("/", 1)[-1]
        for bucket in (self.by_basename, self.by_slug):
            candidates = bucket.get(basename) or bucket.get(_slug_key(basename))
            if candidates:
                same_folder = [path for path in candidates if path.parent == current.parent]
                return (same_folder or candidates)[0]
        # Obsidian-friendly fallback: resolve by note title, then by title slug.
        title_candidates = self.by_title.get(key) or self.by_title.get(basename)
        if title_candidates:
            same_folder = [path for path in title_candidates if path.parent == current.parent]
            return (same_folder or title_candidates)[0]
        slugged = _slug_key(key)
        for bucket in (self.by_title,):
            for title_key, candidates in bucket.items():
                if _slug_key(title_key) == slugged:
                    return candidates[0]
        return None


def _render_frontmatter(meta: dict[str, Any]) -> str:
    if not meta:
        return ""
    rows = []
    for key in sorted(meta, key=lambda item: str(item).lower()):
        value = meta[key]
        if isinstance(value, list):
            rendered = ", ".join(str(item) for item in value)
        elif isinstance(value, dict):
            rendered = json.dumps(_jsonable(value), ensure_ascii=False)
        else:
            rendered = str(value)
        rows.append(
            f"<dt>{html.escape(str(key))}</dt><dd>{html.escape(rendered)}</dd>"
        )
    return '<dl class="frontmatter">' + "".join(rows) + "</dl>"


def _render_inline(text: str, resolver: LinkResolver, current: Path) -> str:
    parts = re.split(r"(`[^`]+`)", text)
    output: list[str] = []
    for part in parts:
        if part.startswith("`") and part.endswith("`") and len(part) >= 2:
            output.append(f"<code>{html.escape(part[1:-1])}</code>")
            continue
        escaped = html.escape(part)

        def replace_wikilink(match: re.Match[str]) -> str:
            raw = match.group(1)
            target = _wikilink_target(raw)
            label = _wikilink_label(raw) or target
            resolved = resolver.resolve(target, current)
            if resolved is not None:
                href = _relative_href(note_href(resolved), Path(note_href(current)))
                return f'<a class="wikilink" href="{href}">{html.escape(label)}</a>'
            return f'<span class="wikilink missing">{html.escape(label)}</span>'

        escaped = WIKILINK_RE.sub(replace_wikilink, escaped)
        escaped = MD_LINK_RE.sub(
            lambda match: (
                f'<a href="{html.escape(match.group(2), quote=True)}">'
                f"{match.group(1)}</a>"
            ),
            escaped,
        )
        escaped = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", escaped)
        escaped = re.sub(r"(?<!\*)\*([^*]+)\*(?!\*)", r"<em>\1</em>", escaped)
        output.append(escaped)
    return "".join(output)


def render_markdown(body: str, resolver: LinkResolver, current: Path) -> str:
    lines = body.splitlines()
    output: list[str] = []
    paragraph: list[str] = []
    list_items: list[str] = []
    list_tag = ""
    in_fence = False
    fence_buffer: list[str] = []

    def flush_paragraph() -> None:
        if paragraph:
            output.append(f"<p>{_render_inline(' '.join(paragraph), resolver, current)}</p>")
            paragraph.clear()

    def flush_list() -> None:
        nonlocal list_tag
        if list_items:
            output.append(f"<{list_tag}>")
            for item in list_items:
                output.append(f"<li>{_render_inline(item, resolver, current)}</li>")
            output.append(f"</{list_tag}>")
            list_items.clear()
            list_tag = ""

    for line in lines:
        if line.lstrip().startswith("```") or line.lstrip().startswith("~~~"):
            flush_paragraph()
            flush_list()
            if in_fence:
                output.append("<pre><code>" + html.escape("\n".join(fence_buffer)) + "</code></pre>")
                fence_buffer.clear()
                in_fence = False
            else:
                in_fence = True
            continue
        if in_fence:
            fence_buffer.append(line)
            continue

        heading = HEADING_RE.match(line)
        if heading:
            flush_paragraph()
            flush_list()
            level = len(heading.group(1))
            output.append(
                f"<h{level}>{_render_inline(heading.group(2), resolver, current)}</h{level}>"
            )
            continue
        if HR_RE.match(line):
            flush_paragraph()
            flush_list()
            output.append("<hr>")
            continue
        unordered = UL_RE.match(line)
        ordered = OL_RE.match(line)
        if unordered or ordered:
            flush_paragraph()
            tag = "ul" if unordered else "ol"
            if list_tag != tag:
                flush_list()
                list_tag = tag
            list_items.append((unordered or ordered).group(1))
            continue
        if line.startswith(">"):
            flush_paragraph()
            flush_list()
            output.append(
                f"<blockquote>{_render_inline(line.lstrip('>').strip(), resolver, current)}</blockquote>"
            )
            continue
        if not line.strip():
            flush_paragraph()
            flush_list()
            continue
        paragraph.append(line.strip())

    flush_paragraph()
    flush_list()
    if in_fence and fence_buffer:
        output.append("<pre><code>" + html.escape("\n".join(fence_buffer)) + "</code></pre>")
    return "\n".join(output)


def _relative_href(target: str, current: Path) -> str:
    start = current.parent.as_posix() or "."
    value = posixpath.relpath(target, start=start)
    return quote(value, safe="/.")


def render_note_html(
    title: str,
    meta: dict[str, Any],
    body: str,
    rel_path: Path,
    resolver: LinkResolver,
) -> str:
    page_rel = Path(note_href(rel_path))
    stylesheet = _relative_href("assets/static-site.css", page_rel)
    home = _relative_href("index.html", page_rel)
    body_html = render_markdown(body, resolver, rel_path)
    return f"""<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="generator" content="wiki-forge static export">
  <title>{html.escape(title)} · Wiki-Forge</title>
  <link rel="stylesheet" href="{stylesheet}">
</head>
<body class="note-page">
  <nav class="note-nav"><a href="{home}">← Indice</a></nav>
  <main class="note">
    <h1>{html.escape(title)}</h1>
    {_render_frontmatter(meta)}
    <article class="markdown-body">
{body_html}
    </article>
  </main>
</body>
</html>
"""


def _build_search_index(
    notes: list[tuple[Path, dict[str, Any], str]],
) -> dict[str, Any]:
    items = []
    for rel_path, meta, body in notes:
        title = _title_for(meta, body, rel_path)
        items.append(
            {
                "id": note_id(rel_path),
                "path": rel_path.as_posix(),
                "href": note_href(rel_path),
                "title": title,
                "status": str(meta.get("status", meta.get("stato", ""))).lower(),
                "tags": _tags_for(meta),
                "group": rel_path.parts[0] if len(rel_path.parts) > 1 else "root",
                "text": body,
            }
        )
    return {"count": len(items), "notes": items}


def _build_graph(
    notes: list[tuple[Path, dict[str, Any], str]],
    resolver: LinkResolver,
) -> dict[str, Any]:
    rel_to_note = {rel_path: (meta, body) for rel_path, meta, body in notes}
    nodes = []
    for rel_path, meta, body in notes:
        nodes.append(
            {
                "id": note_id(rel_path),
                "label": _title_for(meta, body, rel_path),
                "path": rel_path.as_posix(),
                "href": note_href(rel_path),
                "group": rel_path.parts[0] if len(rel_path.parts) > 1 else "root",
            }
        )
    links: list[dict[str, str]] = []
    seen: set[tuple[str, str]] = set()
    for rel_path, _meta, body in notes:
        source = note_id(rel_path)
        for raw in extract_wikilinks(body):
            target_rel = resolver.resolve(_wikilink_target(raw), rel_path)
            if target_rel is None or target_rel not in rel_to_note:
                continue
            target = note_id(target_rel)
            if source == target or (source, target) in seen:
                continue
            seen.add((source, target))
            links.append({"source": source, "target": target})
    links.sort(key=lambda item: (item["source"], item["target"]))
    nodes.sort(key=lambda item: item["id"])
    return {"count": len(nodes), "nodes": nodes, "links": links}


def export_site(wiki_dir: Path, out_dir: Path, site_title: str = "Wiki-Forge") -> dict[str, Any]:
    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    exported: list[str] = []
    skipped: list[str] = []
    notes: list[tuple[Path, dict[str, Any], str]] = []
    wikilink_count = 0
    frontmatter_preserved = True

    for md in sorted(wiki_dir.rglob("*.md")):
        rel = md.relative_to(wiki_dir)
        if any(part == "raw" or part.startswith("raw") for part in rel.parts):
            skipped.append(rel.as_posix())
            continue
        raw_bytes = md.read_bytes()
        text = raw_bytes.decode("utf-8", errors="replace")
        meta, content = parse_frontmatter(text)
        if not is_stable(meta):
            skipped.append(rel.as_posix())
            continue
        target = out_dir / rel
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(raw_bytes)
        if target.read_bytes() != raw_bytes:
            frontmatter_preserved = False
        exported.append(rel.as_posix())
        wikilink_count += len(extract_wikilinks(content))
        notes.append((rel, meta, content))

    resolver = LinkResolver(notes)
    for rel, meta, content in notes:
        target = out_dir / note_href(rel)
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(
            render_note_html(_title_for(meta, content, rel), meta, content, rel, resolver),
            encoding="utf-8",
        )

    search_index = _build_search_index(notes)
    graph = _build_graph(notes, resolver)
    (out_dir / "search-index.json").write_text(
        json.dumps(search_index, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    (out_dir / "graph.json").write_text(
        json.dumps(graph, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    _write_assets(out_dir, site_title)

    index = {
        "generated_by": "scripts/export_static_site.py",
        "generated_at": _dt.datetime.now(tz=_dt.timezone.utc).isoformat(),
        "count": len(exported),
        "exported": exported,
        "skipped": skipped,
        "html_pages": [note_href(Path(path)) for path in exported],
        "search_index": "search-index.json",
        "graph": "graph.json",
        "obsidian": {
            "frontmatter_preserved": frontmatter_preserved,
            "wikilinks_preserved": True,
            "wikilink_count": wikilink_count,
        },
    }
    (out_dir / "index.json").write_text(
        json.dumps(index, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    return index


def _write_assets(out_dir: Path, site_title: str) -> None:
    assets = out_dir / "assets"
    assets.mkdir(parents=True, exist_ok=True)
    (out_dir / "index.html").write_text(_index_html(site_title), encoding="utf-8")
    (assets / "static-site.css").write_text(_SITE_CSS, encoding="utf-8")
    (assets / "static-site.js").write_text(_SITE_JS, encoding="utf-8")


def _index_html(site_title: str) -> str:
    return f"""<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="generator" content="wiki-forge static export">
  <title>{html.escape(site_title)} · Static Export</title>
  <link rel="stylesheet" href="assets/static-site.css">
</head>
<body class="index-page">
  <header class="site-header">
    <h1>{html.escape(site_title)}</h1>
    <p class="subtitle">Solo note <code>status: stable</code> · ricerca locale e grafo dei wikilink</p>
  </header>
  <main class="layout">
    <section class="search-panel" aria-labelledby="search-heading">
      <h2 id="search-heading">Cerca</h2>
      <label class="visually-hidden" for="search">Cerca nelle note</label>
      <input id="search" type="search" placeholder="Cerca titolo, tag o testo…" autocomplete="off">
      <p id="search-meta" class="meta" aria-live="polite"></p>
      <ul id="results" class="results"></ul>
    </section>
    <section class="graph-panel" aria-labelledby="graph-heading">
      <h2 id="graph-heading">Grafo dei wikilink</h2>
      <canvas id="graph" width="900" height="560" aria-label="Grafo delle note stabili"></canvas>
      <p class="hint">Clicca un nodo per aprire la nota. Il grafo contiene solo note stabili.</p>
    </section>
  </main>
  <script src="assets/static-site.js"></script>
</body>
</html>
"""


_SITE_CSS = """\
:root {
  color-scheme: light dark;
  --bg: #fbfaf7;
  --panel: #ffffff;
  --text: #1d232a;
  --muted: #66717c;
  --line: #dde2e7;
  --accent: #2f6f63;
  --accent-soft: #e5f2ee;
  --code: #f1f3f5;
  --shadow: 0 10px 30px rgba(20, 30, 40, 0.08);
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #121619;
    --panel: #1a2025;
    --text: #e9eef2;
    --muted: #9aa7b2;
    --line: #2c353d;
    --accent: #72c7b4;
    --accent-soft: #1f3a35;
    --code: #222a30;
    --shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
  }
}
* { box-sizing: border-box; }
html { font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  line-height: 1.65;
}
a { color: var(--accent); }
code {
  background: var(--code);
  border-radius: 4px;
  padding: 0.1em 0.35em;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 0.92em;
}
pre {
  background: var(--code);
  border-radius: 8px;
  padding: 1rem;
  overflow: auto;
}
pre code { background: transparent; padding: 0; }
.site-header, .note-nav { padding: 2rem clamp(1rem, 4vw, 3rem) 0; }
.site-header h1 { margin: 0 0 0.25rem; font-size: clamp(1.8rem, 4vw, 2.8rem); }
.subtitle, .meta, .hint { color: var(--muted); }
.layout {
  display: grid;
  grid-template-columns: minmax(280px, 0.9fr) minmax(420px, 1.6fr);
  gap: 1.25rem;
  padding: 1.5rem clamp(1rem, 4vw, 3rem) 3rem;
}
@media (max-width: 900px) { .layout { grid-template-columns: 1fr; } }
.search-panel, .graph-panel, .note {
  background: var(--panel);
  border: 1px solid var(--line);
  border-radius: 14px;
  box-shadow: var(--shadow);
  padding: 1.25rem;
}
.search-panel h2, .graph-panel h2 { margin-top: 0; }
#search {
  width: 100%;
  padding: 0.8rem 0.9rem;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--bg);
  color: var(--text);
  font: inherit;
}
#search:focus { outline: 2px solid var(--accent); outline-offset: 2px; }
.results { list-style: none; margin: 1rem 0 0; padding: 0; max-height: 60vh; overflow: auto; }
.results li { border-top: 1px solid var(--line); padding: 0.75rem 0; }
.results li:first-child { border-top: 0; }
.results a { font-weight: 650; text-decoration: none; }
.results a:hover { text-decoration: underline; }
.results .path { color: var(--muted); font-size: 0.82rem; }
.results .snippet { color: var(--muted); font-size: 0.9rem; margin-top: 0.2rem; }
canvas { width: 100%; height: auto; display: block; border-radius: 10px; background: var(--bg); }
.visually-hidden {
  position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px;
  overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0;
}
.note-nav { padding-bottom: 1rem; }
.note { max-width: 860px; margin: 0 auto 3rem; }
.frontmatter {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 0.2rem 0.8rem;
  margin: 0 0 1.5rem;
  padding: 0.9rem 1rem;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--accent-soft);
  font-size: 0.88rem;
}
.frontmatter dt { color: var(--muted); font-weight: 600; }
.frontmatter dd { margin: 0; overflow-wrap: anywhere; }
.markdown-body h1, .markdown-body h2, .markdown-body h3 { line-height: 1.25; }
.markdown-body img { max-width: 100%; }
.wikilink { text-decoration-style: dotted; }
.wikilink.missing { color: var(--muted); text-decoration: line-through; }
"""


_SITE_JS = r"""\
(async function () {
  const $ = (selector) => document.querySelector(selector);
  const [index, graph] = await Promise.all([
    fetch('search-index.json').then((response) => response.json()),
    fetch('graph.json').then((response) => response.json()),
  ]);
  const notes = (index.notes || []).slice();

  function normalise(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  function snippet(note, query) {
    const text = String(note.text || '').replace(/\s+/g, ' ').trim();
    if (!query) return text.slice(0, 180) + (text.length > 180 ? '…' : '');
    const lower = normalise(text);
    const at = lower.indexOf(query);
    const start = Math.max(0, at - 60);
    const end = Math.min(text.length, at + 140);
    return (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
  }

  function render(query) {
    const needle = normalise(query).trim();
    const tokens = needle ? needle.split(/\s+/).filter(Boolean) : [];
    const matches = notes.filter((note) => {
      if (!tokens.length) return true;
      const haystack = normalise([note.title, note.path, (note.tags || []).join(' '), note.text].join(' '));
      return tokens.every((token) => haystack.includes(token));
    });
    const list = $('#results');
    list.innerHTML = '';
    for (const note of matches.slice(0, 80)) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = encodeURI(note.href);
      link.textContent = note.title || note.path;
      const path = document.createElement('div');
      path.className = 'path';
      path.textContent = note.path;
      const text = document.createElement('div');
      text.className = 'snippet';
      text.textContent = snippet(note, needle);
      item.append(link, path, text);
      list.append(item);
    }
    $('#search-meta').textContent =
      matches.length + (matches.length === 1 ? ' nota' : ' note') +
      (needle ? ' per “' + query + '”' : '');
  }

  const search = $('#search');
  search.addEventListener('input', () => render(search.value));
  render('');

  const canvas = $('#graph');
  if (!canvas || !canvas.getContext) return;
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  const nodes = (graph.nodes || []).map((node, index) => {
    const angle = (index / Math.max(1, graph.nodes.length)) * Math.PI * 2;
    return {
      ...node,
      x: width / 2 + Math.cos(angle) * Math.min(width, height) * 0.34,
      y: height / 2 + Math.sin(angle) * Math.min(width, height) * 0.34,
      vx: 0,
      vy: 0,
    };
  });
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const links = (graph.links || [])
    .map((link) => ({ ...link, source: byId.get(link.source), target: byId.get(link.target) }))
    .filter((link) => link.source && link.target);

  function colour(group) {
    let hash = 0;
    for (const char of String(group || 'root')) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    return `hsl(${hash % 360} 52% 52%)`;
  }

  for (let iteration = 0; iteration < 260; iteration += 1) {
    for (let i = 0; i < nodes.length; i += 1) {
      const a = nodes[i];
      for (let j = i + 1; j < nodes.length; j += 1) {
        const b = nodes[j];
        let dx = a.x - b.x;
        let dy = a.y - b.y;
        let distance = Math.sqrt(dx * dx + dy * dy) || 0.01;
        const force = 4200 / (distance * distance);
        dx = (dx / distance) * force;
        dy = (dy / distance) * force;
        a.vx += dx; a.vy += dy;
        b.vx -= dx; b.vy -= dy;
      }
    }
    for (const link of links) {
      const dx = link.target.x - link.source.x;
      const dy = link.target.y - link.source.y;
      const distance = Math.sqrt(dx * dx + dy * dy) || 0.01;
      const force = (distance - 120) * 0.012;
      const fx = (dx / distance) * force;
      const fy = (dy / distance) * force;
      link.source.vx += fx; link.source.vy += fy;
      link.target.vx -= fx; link.target.vy -= fy;
    }
    for (const node of nodes) {
      node.vx += (width / 2 - node.x) * 0.002;
      node.vy += (height / 2 - node.y) * 0.002;
      node.vx *= 0.82; node.vy *= 0.82;
      node.x = Math.max(24, Math.min(width - 24, node.x + node.vx));
      node.y = Math.max(24, Math.min(height - 24, node.y + node.vy));
    }
  }

  let hovered = null;
  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.lineWidth = 1;
    ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--line') || '#ddd';
    for (const link of links) {
      ctx.beginPath();
      ctx.moveTo(link.source.x, link.source.y);
      ctx.lineTo(link.target.x, link.target.y);
      ctx.stroke();
    }
    for (const node of nodes) {
      ctx.beginPath();
      ctx.arc(node.x, node.y, hovered === node ? 8 : 5.5, 0, Math.PI * 2);
      ctx.fillStyle = colour(node.group);
      ctx.fill();
      if (nodes.length <= 80) {
        ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--muted') || '#666';
        ctx.font = '11px system-ui, sans-serif';
        ctx.fillText(node.label.slice(0, 28), node.x + 9, node.y + 4);
      }
    }
  }
  draw();

  function pointer(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * width,
      y: ((event.clientY - rect.top) / rect.height) * height,
    };
  }
  function nearest(point) {
    let best = null;
    let bestDistance = 14;
    for (const node of nodes) {
      const distance = Math.hypot(node.x - point.x, node.y - point.y);
      if (distance < bestDistance) { best = node; bestDistance = distance; }
    }
    return best;
  }
  canvas.addEventListener('mousemove', (event) => {
    const next = nearest(pointer(event));
    if (next !== hovered) { hovered = next; draw(); }
    canvas.style.cursor = next ? 'pointer' : 'default';
  });
  canvas.addEventListener('click', (event) => {
    const node = nearest(pointer(event));
    if (node) window.location.href = encodeURI(node.href);
  });
})();
"""


def main() -> int:
    check_json_schema("export_static_site")
    parser = argparse.ArgumentParser(description="Export static site of stable notes")
    parser.add_argument("--wiki", default="wiki", help="Wiki directory relative to repo root or absolute")
    parser.add_argument("--output", default="output/static-site", help="Output directory")
    parser.add_argument("--title", default="Wiki-Forge", help="Site title")
    parser.add_argument("--json", action="store_true", help="Emit JSON summary")
    args = parser.parse_args()

    wiki_dir = resolve_dir(args.wiki, "wiki")
    out_dir = resolve_path(args.output, "output/static-site")
    index = export_site(wiki_dir, out_dir, args.title)
    print(f"Exported {index['count']} stable notes to {out_dir}")
    if args.json:
        print(json.dumps(index, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
