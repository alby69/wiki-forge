#!/usr/bin/env python3
"""Bibliography parsing, normalisation and citation helpers.

The module is shared by ``import_bibliography.py``, ``generate_thesis.py`` and
the Pandoc/Python export scripts.  It accepts:

* BibTeX (``.bib``)
* CSL-JSON (the format exported by Zotero's *Better CSL JSON* / CSL JSON)
* Zotero API / Zotero JSON exports (``items`` with a ``data`` object)

Everything is normalised to a small :class:`BibEntry` wrapper around a CSL-JSON
item, so the rest of the pipeline only has to deal with one shape.
"""

from __future__ import annotations

import json
import re
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Iterable

MONTHS = {
    "jan": 1,
    "feb": 2,
    "mar": 3,
    "apr": 4,
    "may": 5,
    "jun": 6,
    "jul": 7,
    "aug": 8,
    "sep": 9,
    "sept": 9,
    "oct": 10,
    "nov": 11,
    "dec": 12,
}

BIBTEX_TYPE_MAP = {
    "article": "article-journal",
    "book": "book",
    "booklet": "pamphlet",
    "conference": "paper-conference",
    "inbook": "chapter",
    "incollection": "chapter",
    "inproceedings": "paper-conference",
    "manual": "book",
    "mastersthesis": "thesis",
    "misc": "article",
    "online": "webpage",
    "phdthesis": "thesis",
    "proceedings": "book",
    "techreport": "report",
    "unpublished": "manuscript",
    "webpage": "webpage",
}

ZOTERO_TYPE_MAP = {
    "artwork": "graphic",
    "audioRecording": "song",
    "blogPost": "post-weblog",
    "book": "book",
    "bookSection": "chapter",
    "case": "legal_case",
    "conferencePaper": "paper-conference",
    "dataset": "dataset",
    "dictionaryEntry": "entry-dictionary",
    "document": "document",
    "email": "personal_communication",
    "encyclopediaArticle": "entry-encyclopedia",
    "film": "motion_picture",
    "forumPost": "post",
    "hearing": "hearing",
    "instantMessage": "personal_communication",
    "interview": "interview",
    "journalArticle": "article-journal",
    "letter": "personal_communication",
    "magazineArticle": "article-magazine",
    "manuscript": "manuscript",
    "map": "map",
    "newspaperArticle": "article-newspaper",
    "patent": "patent",
    "podcast": "song",
    "presentation": "speech",
    "radioBroadcast": "broadcast",
    "report": "report",
    "statute": "legislation",
    "thesis": "thesis",
    "tvBroadcast": "broadcast",
    "videoRecording": "motion_picture",
    "webpage": "webpage",
}

KEY_STOPWORDS = {
    "the", "a", "an", "and", "of", "on", "in", "for", "to", "with",
    "la", "il", "un", "una", "di", "del", "della", "e", "le", "lo", "gli", "i",
}
CITATION_RE = re.compile(r"\[([^\[\]]*?@[^\[\]]*?)\]")
CITE_KEY_RE = re.compile(r"@([A-Za-z0-9_:.\-]+)")

_ACCENTS = {
    "\\`a": "à",
    "\\`e": "è",
    "\\`i": "ì",
    "\\`o": "ò",
    "\\`u": "ù",
    "\\'a": "á",
    "\\'e": "é",
    "\\'i": "í",
    "\\'o": "ó",
    "\\'u": "ú",
    '\\"a': "ä",
    '\\"e': "ë",
    '\\"i': "ï",
    '\\"o': "ö",
    '\\"u': "ü",
    "\\^a": "â",
    "\\^e": "ê",
    "\\^i": "î",
    "\\^o": "ô",
    "\\^u": "û",
    "\\~n": "ñ",
    "\\c{c}": "ç",
}


@dataclass
class BibEntry:
    """A bibliography entry with a stable cite key and CSL-JSON data."""

    cite_key: str
    csl: dict[str, Any] = field(default_factory=dict)
    source: str = ""

    @property
    def type(self) -> str:
        return str(self.csl.get("type") or "article")

    @property
    def title(self) -> str:
        return _text(self.csl.get("title") or "")

    def people(self, role: str = "author") -> list[dict[str, Any]]:
        people = self.csl.get(role)
        return [p for p in people if isinstance(p, dict)] if isinstance(people, list) else []

    def year(self) -> str:
        return _year_from_issued(self.csl.get("issued"))


def _text(value: Any) -> str:
    if value is None:
        return ""
    if isinstance(value, list):
        return ", ".join(_text(item) for item in value)
    if isinstance(value, dict):
        return _text(value.get("literal") or value.get("family") or value.get("name") or "")
    return str(value)


def clean_latex(value: str) -> str:
    """Turn the most common LaTeX decorations into readable Unicode text."""
    text = str(value or "")
    for latex, unicode_char in _ACCENTS.items():
        text = text.replace(latex, unicode_char)
        text = text.replace(latex.replace("\\", "\\\\"), unicode_char)
    text = text.replace("~", " ")
    text = text.replace("---", "—").replace("--", "–")
    text = text.replace("\\&", "&").replace("\\%", "%").replace("\\_", "_")
    # BibTeX protection braces: {DNA} -> DNA, but keep literal braces in text.
    text = re.sub(r"\{([^{}]*)\}", r"\1", text)
    # Collapse whitespace introduced by line-wrapped fields.
    text = re.sub(r"\s+", " ", text).strip()
    return text


def _consume_balanced(text: str, start: int, opener: str = "{", closer: str = "}") -> tuple[str, int]:
    """Return ``(inner, index_after_closer)`` for a balanced region."""
    if start >= len(text) or text[start] != opener:
        return "", start
    depth = 0
    i = start
    while i < len(text):
        char = text[i]
        if char == "\\" and i + 1 < len(text):
            i += 2
            continue
        if char == opener:
            depth += 1
        elif char == closer:
            depth -= 1
            if depth == 0:
                return text[start + 1 : i], i + 1
        i += 1
    return text[start + 1 :], len(text)


def _split_top_level(text: str, separator: str, maxsplit: int = -1) -> list[str]:
    parts: list[str] = []
    current: list[str] = []
    depth = 0
    in_quote = False
    splits = 0
    i = 0
    while i < len(text):
        char = text[i]
        if char == "\\" and i + 1 < len(text):
            current.append(text[i : i + 2])
            i += 2
            continue
        if char == '"' and depth == 0:
            in_quote = not in_quote
            current.append(char)
        elif not in_quote and char == "{":
            depth += 1
            current.append(char)
        elif not in_quote and char == "}":
            depth = max(0, depth - 1)
            current.append(char)
        elif not in_quote and depth == 0 and char == separator and (maxsplit < 0 or splits < maxsplit):
            parts.append("".join(current))
            current = []
            splits += 1
        else:
            current.append(char)
        i += 1
    parts.append("".join(current))
    return parts


def _parse_bibtex_fields(body: str) -> dict[str, str]:
    fields: dict[str, str] = {}
    i = 0
    while i < len(body):
        while i < len(body) and body[i] in ",\n\r\t ":
            i += 1
        match = re.match(r"([A-Za-z][A-Za-z0-9_-]*)\s*=", body[i:])
        if not match:
            i += 1
            continue
        name = match.group(1).lower()
        i += match.end()
        while i < len(body) and body[i].isspace():
            i += 1
        if i >= len(body):
            break
        if body[i] == "{":
            value, i = _consume_balanced(body, i, "{", "}")
        elif body[i] == '"':
            j = i + 1
            buffer: list[str] = []
            while j < len(body):
                if body[j] == "\\" and j + 1 < len(body):
                    buffer.append(body[j : j + 2])
                    j += 2
                    continue
                if body[j] == '"':
                    break
                buffer.append(body[j])
                j += 1
            value = "".join(buffer)
            i = j + 1
        else:
            comma = body.find(",", i)
            if comma == -1:
                comma = len(body)
            value = body[i:comma].strip()
            i = comma
        fields[name] = clean_latex(value)
    return fields


def _iter_bibtex_blocks(text: str):
    """Yield ``(entry_type, inner)`` for each top-level ``@type{...}`` block."""
    i = 0
    while i < len(text):
        at = text.find("@", i)
        if at == -1:
            break
        match = re.match(r"@([A-Za-z]+)\s*([{(])", text[at:])
        if not match:
            i = at + 1
            continue
        entry_type = match.group(1).lower()
        opener = match.group(2)
        closer = "}" if opener == "{" else ")"
        inner, end = _consume_balanced(text, at + match.end() - 1, opener, closer)
        i = end
        yield entry_type, inner


def parse_bibtex(text: str) -> list[dict[str, Any]]:
    """Parse BibTeX into CSL-JSON dictionaries (best effort, no external deps)."""
    # First pass: collect @string macros, which may be defined anywhere in the file.
    strings: dict[str, str] = {}
    for entry_type, inner in _iter_bibtex_blocks(text):
        if entry_type == "string":
            parts = _split_top_level(inner, "=", 1)
            if len(parts) == 2:
                strings[parts[0].strip().lower()] = clean_latex(parts[1].strip().strip("{}"))
    # Second pass: real entries.
    entries: list[dict[str, Any]] = []
    for entry_type, inner in _iter_bibtex_blocks(text):
        if entry_type in {"comment", "preamble", "string"}:
            continue
        key, _, body = inner.partition(",")
        cite_key = clean_latex(key.strip()) or _generated_key({"title": body})
        fields = _parse_bibtex_fields(body)
        for name, value in list(fields.items()):
            if value.strip().lower() in strings:
                fields[name] = strings[value.strip().lower()]
        csl = _csl_from_bibtex_fields(cite_key, entry_type, fields)
        entries.append(csl)
    return entries


def _csl_from_bibtex_fields(cite_key: str, entry_type: str, fields: dict[str, str]) -> dict[str, Any]:
    csl: dict[str, Any] = {
        "id": cite_key,
        "type": BIBTEX_TYPE_MAP.get(entry_type, entry_type or "article"),
    }
    title = fields.get("title")
    if title:
        csl["title"] = title
    authors = _parse_person_list(fields.get("author", ""))
    if authors:
        csl["author"] = authors
    editors = _parse_person_list(fields.get("editor", ""))
    if editors:
        csl["editor"] = editors
    year = fields.get("year")
    month = fields.get("month")
    issued = _issued_from_parts(year, month, fields.get("day"))
    if issued:
        csl["issued"] = issued
    container = (
        fields.get("journal")
        or fields.get("booktitle")
        or fields.get("organization")
        or fields.get("publisher")
    )
    if container:
        csl["container-title"] = container
    for source, target in (
        ("publisher", "publisher"),
        ("address", "publisher-place"),
        ("volume", "volume"),
        ("number", "issue"),
        ("pages", "page"),
        ("doi", "DOI"),
        ("url", "URL"),
        ("isbn", "ISBN"),
        ("issn", "ISSN"),
        ("edition", "edition"),
        ("language", "language"),
        ("abstract", "abstract"),
        ("note", "note"),
        ("school", "publisher"),
        ("institution", "publisher"),
    ):
        value = fields.get(source)
        if value and target not in csl:
            csl[target] = value
    if fields.get("howpublished") and "URL" not in csl:
        csl["URL"] = fields["howpublished"]
    return csl


def _parse_person_list(value: str) -> list[dict[str, str]]:
    raw = clean_latex(value)
    if not raw:
        return []
    people: list[dict[str, str]] = []
    for part in re.split(r"\s+and\s+", raw, flags=re.IGNORECASE):
        name = part.strip()
        if not name or name.lower() == "others":
            continue
        if "," in name:
            family, given = (piece.strip() for piece in name.split(",", 1))
            people.append({"family": family, "given": given} if given else {"family": family})
        else:
            tokens = name.split()
            if len(tokens) == 1:
                people.append({"literal": name})
            else:
                people.append({"family": tokens[-1], "given": " ".join(tokens[:-1])})
    return people


def _issued_from_parts(year: Any, month: Any = None, day: Any = None) -> dict[str, Any] | None:
    match = re.search(r"\d{4}", str(year or ""))
    if not match:
        return None
    parts: list[int] = [int(match.group(0))]
    month_number = _month_number(month)
    if month_number:
        parts.append(month_number)
        day_match = re.search(r"\d{1,2}", str(day or ""))
        if day_match:
            parts.append(int(day_match.group(0)))
    return {"date-parts": [parts]}


def _month_number(value: Any) -> int | None:
    if value is None:
        return None
    text = str(value).strip().lower().strip("{}")
    if text.isdigit():
        number = int(text)
        return number if 1 <= number <= 12 else None
    return MONTHS.get(text)


def _year_from_issued(issued: Any) -> str:
    if not isinstance(issued, dict):
        return ""
    parts = issued.get("date-parts")
    if isinstance(parts, list) and parts and isinstance(parts[0], list) and parts[0]:
        return str(parts[0][0])
    if isinstance(parts, str):
        match = re.search(r"\d{4}", parts)
        return match.group(0) if match else ""
    return ""


def _date_parts_from_string(value: Any) -> dict[str, Any] | None:
    text = str(value or "")
    match = re.search(r"(\d{4})(?:-(\d{1,2}))?(?:-(\d{1,2}))?", text)
    if not match:
        return None
    parts = [int(match.group(1))]
    if match.group(2) and int(match.group(2)) > 0:
        parts.append(int(match.group(2)))
        if match.group(3) and int(match.group(3)) > 0:
            parts.append(int(match.group(3)))
    return {"date-parts": [parts]}


def parse_csl_json(text: str) -> list[dict[str, Any]]:
    data = json.loads(text)
    if isinstance(data, dict) and isinstance(data.get("items"), list):
        data = data["items"]
    if isinstance(data, dict):
        data = [data]
    if not isinstance(data, list):
        raise ValueError("CSL-JSON must be an object or an array of objects")
    entries: list[dict[str, Any]] = []
    for item in data:
        if isinstance(item, dict):
            entries.append(_normalise_csl_or_zotero(item))
    return entries


def parse_zotero_json(text: str) -> list[dict[str, Any]]:
    data = json.loads(text)
    if isinstance(data, dict) and isinstance(data.get("items"), list):
        data = data["items"]
    if isinstance(data, dict):
        data = [data]
    if not isinstance(data, list):
        raise ValueError("Zotero JSON must be an object or an array of objects")
    entries: list[dict[str, Any]] = []
    for item in data:
        if isinstance(item, dict):
            entries.append(_normalise_csl_or_zotero(item))
    return entries


def _normalise_csl_or_zotero(item: dict[str, Any]) -> dict[str, Any]:
    payload = item.get("data") if isinstance(item.get("data"), dict) else item
    assert isinstance(payload, dict)
    has_zotero_shape = "itemType" in payload or "creators" in payload
    if not has_zotero_shape:
        csl = dict(payload)
        csl["id"] = str(
            csl.get("id")
            or csl.get("citation-key")
            or csl.get("cite_key")
            or item.get("key")
            or item.get("id")
            or ""
        ).strip()
        csl.setdefault("type", "article")
        if "issued" not in csl and csl.get("date"):
            issued = _date_parts_from_string(csl.get("date"))
            if issued:
                csl["issued"] = issued
        return csl

    csl: dict[str, Any] = {
        "id": str(
            payload.get("citation-key")
            or payload.get("cite_key")
            or payload.get("key")
            or payload.get("id")
            or item.get("key")
            or item.get("id")
            or ""
        ).strip(),
        "type": ZOTERO_TYPE_MAP.get(str(payload.get("itemType") or ""), "article"),
    }
    for source, target in (
        ("title", "title"),
        ("shortTitle", "title-short"),
        ("publicationTitle", "container-title"),
        ("proceedingsTitle", "container-title"),
        ("bookTitle", "container-title"),
        ("websiteTitle", "container-title"),
        ("publisher", "publisher"),
        ("place", "publisher-place"),
        ("volume", "volume"),
        ("issue", "issue"),
        ("pages", "page"),
        ("DOI", "DOI"),
        ("url", "URL"),
        ("ISBN", "ISBN"),
        ("ISSN", "ISSN"),
        ("edition", "edition"),
        ("language", "language"),
        ("abstractNote", "abstract"),
        ("extra", "note"),
    ):
        value = payload.get(source)
        if value not in (None, ""):
            csl[target] = value
    creators = payload.get("creators")
    if isinstance(creators, list):
        people: dict[str, list[dict[str, str]]] = {"author": [], "editor": []}
        for creator in creators:
            if not isinstance(creator, dict):
                continue
            role = str(creator.get("creatorType") or "author")
            if role not in people:
                continue
            if creator.get("name"):
                people[role].append({"literal": str(creator["name"])})
            elif creator.get("lastName") or creator.get("firstName"):
                person = {"family": str(creator.get("lastName") or "")}
                if creator.get("firstName"):
                    person["given"] = str(creator["firstName"])
                people[role].append(person)
        for role, names in people.items():
            if names:
                csl[role] = names
    if "issued" not in csl:
        issued = _date_parts_from_string(payload.get("date"))
        if issued:
            csl["issued"] = issued
    return csl


def load_bibliography(path: str | Path, fmt: str = "auto") -> list[BibEntry]:
    """Load a bibliography file and return normalised, uniquely-keyed entries."""
    file_path = Path(path)
    text = file_path.read_text(encoding="utf-8")
    resolved = (fmt or "auto").lower().replace("_", "-")
    if resolved == "auto":
        suffix = file_path.suffix.lower()
        stripped = text.lstrip()
        if suffix == ".bib" or stripped.startswith("@"):
            resolved = "bibtex"
        elif suffix == ".json":
            try:
                data = json.loads(text)
            except json.JSONDecodeError:
                resolved = "csl-json"
            else:
                sample = data.get("items") if isinstance(data, dict) else data
                if isinstance(sample, list) and any(
                    isinstance(item, dict)
                    and ("data" in item or "itemType" in item or "creators" in item)
                    for item in sample
                ):
                    resolved = "zotero"
                else:
                    resolved = "csl-json"
        else:
            resolved = "csl-json"
    if resolved in {"bib", "bibtex"}:
        raw_entries = parse_bibtex(text)
    elif resolved in {"zotero", "zotero-json"}:
        raw_entries = parse_zotero_json(text)
    elif resolved in {"csl", "csl-json", "json"}:
        raw_entries = parse_csl_json(text)
    else:
        raise ValueError(f"Unsupported bibliography format: {fmt}")
    return normalise_entries(raw_entries)


def normalise_entries(raw_entries: Iterable[dict[str, Any]]) -> list[BibEntry]:
    """Ensure every entry has a unique, non-empty cite key."""
    entries: list[BibEntry] = []
    used: set[str] = set()
    for raw in raw_entries:
        if not isinstance(raw, dict):
            continue
        csl = dict(raw)
        key = _sanitise_key(str(csl.get("id") or ""))
        if not key:
            key = _generated_key(csl)
        base = key
        suffix = 2
        while key in used:
            key = f"{base}-{suffix}"
            suffix += 1
        used.add(key)
        csl["id"] = key
        csl.setdefault("type", "article")
        entries.append(BibEntry(cite_key=key, csl=csl))
    return entries


def _sanitise_key(value: str) -> str:
    key = value.strip()
    key = re.sub(r"[\s]+", "-", key)
    key = re.sub(r"[^A-Za-z0-9_:.\-]", "", key)
    return key


def _generated_key(csl: dict[str, Any]) -> str:
    authors = csl.get("author")
    family = ""
    if isinstance(authors, list) and authors:
        first = authors[0]
        if isinstance(first, dict):
            family = str(first.get("family") or first.get("literal") or "")
    family = re.sub(r"[^A-Za-z0-9]", "", family).lower()
    year = _year_from_issued(csl.get("issued"))
    title = str(csl.get("title") or "")
    title_word = ""
    for word in re.findall(r"[A-Za-z0-9]+", title):
        if len(word) > 2 and word.lower() not in KEY_STOPWORDS:
            title_word = word.lower()
            break
    key = f"{family or 'ref'}{year}{title_word}"
    return key or "ref"


def to_csl_json(entries: Iterable[BibEntry]) -> list[dict[str, Any]]:
    """Return a CSL-JSON compatible list with keys aligned to cite keys."""
    result: list[dict[str, Any]] = []
    for entry in entries:
        item = dict(entry.csl)
        item["id"] = entry.cite_key
        result.append(item)
    return result


def write_csl_json(entries: Iterable[BibEntry], path: str | Path) -> Path:
    target = Path(path)
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(to_csl_json(entries), ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return target


def _person_family(person: dict[str, Any]) -> str:
    return clean_latex(str(person.get("family") or person.get("literal") or person.get("name") or "")).strip()


def _person_given(person: dict[str, Any]) -> str:
    return clean_latex(str(person.get("given") or "")).strip()


def _initials(given: str) -> str:
    if not given:
        return ""
    pieces = []
    for token in re.split(r"[\s.\-]+", given):
        if not token:
            continue
        pieces.append(f"{token[0].upper()}.")
    return " ".join(pieces)


def author_short(entry: BibEntry) -> str:
    people = entry.people("author") or entry.people("editor")
    families = [_person_family(person) for person in people if _person_family(person)]
    if not families:
        title = entry.title
        return (title[:40] + "…") if len(title) > 40 else (title or "Anonimo")
    if len(families) == 1:
        return families[0]
    if len(families) == 2:
        return f"{families[0]} & {families[1]}"
    return f"{families[0]} et al."


def author_full(entry: BibEntry) -> str:
    people = entry.people("author") or entry.people("editor")
    if not people:
        return ""
    formatted = []
    for person in people:
        family = _person_family(person)
        given = _initials(_person_given(person))
        if family and given:
            formatted.append(f"{family}, {given}")
        elif family:
            formatted.append(family)
    if not formatted:
        return ""
    if len(formatted) == 1:
        return formatted[0]
    if len(formatted) == 2:
        return f"{formatted[0]}, & {formatted[1]}"
    return f"{', '.join(formatted[:-1])}, & {formatted[-1]}"


def entry_year(entry: BibEntry) -> str:
    return entry.year()


def format_citation_item(entry: BibEntry) -> str:
    year = entry_year(entry) or "s.d."
    return f"{author_short(entry)}, {year}"


def format_citation_group(entries: Iterable[BibEntry]) -> str:
    return "; ".join(format_citation_item(entry) for entry in entries)


def format_bibliography_entry(entry: BibEntry) -> str:
    """Render an APA-like author-date reference (also used as PDF fallback)."""
    pieces: list[str] = []
    authors = author_full(entry)
    if authors:
        pieces.append(authors)
    year = entry_year(entry)
    pieces.append(f"({year or 's.d.'}).")
    title = entry.title
    if title:
        csl_type = entry.type
        if csl_type in {"book", "report", "thesis", "manuscript", "pamphlet"}:
            pieces.append(f"*{title}*.")
        else:
            pieces.append(f"{title}.")
    container = clean_latex(str(entry.csl.get("container-title") or ""))
    if container:
        container_text = f"*{container}*"
        volume = clean_latex(str(entry.csl.get("volume") or ""))
        issue = clean_latex(str(entry.csl.get("issue") or ""))
        page = clean_latex(str(entry.csl.get("page") or ""))
        if volume:
            container_text += f", {volume}"
            if issue:
                container_text += f"({issue})"
        if page:
            container_text += f", {page.replace('-', '–')}"
        pieces.append(f"{container_text}.")
    publisher = clean_latex(str(entry.csl.get("publisher") or ""))
    place = clean_latex(str(entry.csl.get("publisher-place") or ""))
    if publisher:
        pieces.append(f"{place}: {publisher}." if place else f"{publisher}.")
    doi = clean_latex(str(entry.csl.get("DOI") or ""))
    url = clean_latex(str(entry.csl.get("URL") or ""))
    if doi:
        pieces.append(f"https://doi.org/{doi}")
    elif url:
        pieces.append(url)
    return " ".join(piece for piece in pieces if piece).strip()


def render_bibliography_section(entries: Iterable[BibEntry], heading: str = "## Bibliografia") -> str:
    ordered = sorted(
        entries,
        key=lambda entry: (author_short(entry).lower(), entry_year(entry), entry.title.lower()),
    )
    lines = [heading, ""]
    for entry in ordered:
        lines.append(f"- [@{entry.cite_key}] {format_bibliography_entry(entry)}")
    lines.append("")
    return "\n".join(lines)


def render_bibliography_note(
    entries: Iterable[BibEntry],
    title: str = "Bibliography",
    status: str = "draft",
) -> str:
    entries = list(entries)
    keys = ", ".join(entry.cite_key for entry in entries)
    lines = [
        "---",
        f"title: {json.dumps(title, ensure_ascii=False)}",
        f"status: {status}",
        "bibliography: true",
        f"entries: {len(entries)}",
        "cite_keys: [" + keys + "]" if keys else "cite_keys: []",
        "---",
        "",
        f"# {title}",
        "",
        render_bibliography_section(entries, heading="").strip(),
        "",
    ]
    return "\n".join(lines).rstrip() + "\n"


def resolve_citations(text: str, entries: Iterable[BibEntry]) -> tuple[str, list[str]]:
    """Replace Pandoc-style ``[@key]`` citations with author-year text.

    Unknown keys are left untouched and returned so the caller can warn or fail.
    Fenced code blocks are skipped so sample syntax survives.
    """
    by_key = {entry.cite_key: entry for entry in entries}
    unresolved: set[str] = set()

    def replace_on_line(line: str) -> str:
        def replace(match: re.Match[str]) -> str:
            inner = match.group(1)
            keys = list(dict.fromkeys(CITE_KEY_RE.findall(inner)))
            if not keys:
                return match.group(0)
            missing = [key for key in keys if key not in by_key]
            if missing:
                unresolved.update(missing)
                return match.group(0)
            formatted = format_citation_group(by_key[key] for key in keys)
            key_matches = list(CITE_KEY_RE.finditer(inner))
            prefix = inner[: key_matches[0].start()].strip(" ,;")
            suffix = inner[key_matches[-1].end() :].strip(" ,;")
            body = formatted
            if prefix:
                body = f"{prefix} {body}"
            if suffix:
                body = f"{body}, {suffix}"
            return f"({body})"

        return CITATION_RE.sub(replace, line)

    output: list[str] = []
    in_fence = False
    for line in text.splitlines(keepends=True):
        stripped = line.lstrip()
        if stripped.startswith("```") or stripped.startswith("~~~"):
            in_fence = not in_fence
            output.append(line)
            continue
        output.append(line if in_fence else replace_on_line(line))
    return "".join(output), sorted(unresolved)


def bibliography_summary(entries: Iterable[BibEntry]) -> dict[str, Any]:
    entries = list(entries)
    return {
        "count": len(entries),
        "keys": [entry.cite_key for entry in entries],
        "types": sorted({entry.type for entry in entries}),
    }


def normalise_text_for_search(value: str) -> str:
    """Lowercase and strip accents, used by the static-site search index."""
    decomposed = unicodedata.normalize("NFKD", str(value or ""))
    return "".join(char for char in decomposed if not unicodedata.combining(char)).lower()
