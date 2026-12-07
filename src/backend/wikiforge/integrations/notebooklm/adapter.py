"""Fail-closed adapter for the optional ``notebooklm-py`` integration.

Design constraints (Phase 114):

* The core never imports ``notebooklm``. ``load_client()`` is the only place
  that touches the dependency, and it raises ``NotebookLmUnavailable`` when the
  optional extra is not installed.
* Everything written by this adapter lands in ``raw/notebooklm/<notebook_id>``
  with ``status: draft`` and ``trust: untrusted``. It never writes to ``wiki/``
  and never promotes a note to ``stable``.
* State-changing remote operations are recorded before they run. If a previous
  attempt ended ``started`` or ``unknown`` the adapter refuses to replay it
  unless the caller explicitly passes ``force=True`` (``CommitState``-style
  reconciliation for unofficial APIs that are not idempotent).
"""

from __future__ import annotations

import hashlib
import json
import os
import re
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Mapping, Protocol, Sequence

from src.backend.wikiforge.security.content_security import redact_secrets, validate_url

STATE_FILE = "_notebooklm_state.json"
MANIFEST_FILE = "manifest.json"
REIMPORT_FILE = "reimport.json"

TRUTHY = {"1", "true", "yes", "on"}

# Logical artifact kinds exposed by the CLI and mapped to the unofficial
# ``notebooklm-py`` method names. Keeping the mapping here means version drift
# in the upstream package stays contained in ``NotebookLmClientPipeline``.
ARTIFACT_METHODS: dict[str, str] = {
    "audio": "generate_audio",
    "video": "generate_video",
    "slide_deck": "generate_slide_deck",
    "infographic": "generate_infographic",
    "quiz": "generate_quiz",
    "flashcards": "generate_flashcards",
    "report": "generate_report",
    "data_table": "generate_data_table",
    "mind_map": "generate_mind_map",
}

ARTIFACT_EXTENSIONS: dict[str, str] = {
    "audio": ".mp3",
    "video": ".mp4",
    "slide_deck": ".pptx",
    "infographic": ".png",
    "quiz": ".json",
    "flashcards": ".json",
    "report": ".md",
    "data_table": ".csv",
    "mind_map": ".json",
}

SOURCE_KINDS = frozenset({"url", "text", "file"})
RESEARCH_DEPTHS = frozenset({"fast", "deep"})
DEFAULT_MAX_SOURCES = 50
MAX_SOURCES_LIMIT = 500


class NotebookLmError(RuntimeError):
    """Base error with a stable machine-readable ``code``."""

    code = "notebooklm-error"

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.message = message


class NotebookLmDisabled(NotebookLmError):
    code = "disabled"


class NotebookLmUnavailable(NotebookLmError):
    code = "not-installed"


class NotebookLmAuthError(NotebookLmError):
    code = "auth-required"


class NotebookLmFeatureUnavailable(NotebookLmError):
    code = "artifact-feature-unavailable"


class NotebookLmReplayBlocked(NotebookLmError):
    code = "non-idempotent-replay"


def _utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def _sha256(data: bytes | str) -> str:
    if isinstance(data, str):
        data = data.encode("utf-8")
    return hashlib.sha256(data).hexdigest()


def _slug(value: str, fallback: str = "source") -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9._-]+", "-", value.strip()).strip("-").lower()
    return cleaned[:80] or fallback


def _maybe_await(value: Any) -> Any:
    """Resolve an awaitable without importing inspect at module import time."""
    if hasattr(value, "__await__"):
        return value
    return value


async def _await(value: Any) -> Any:
    result = _maybe_await(value)
    if hasattr(result, "__await__"):
        return await result
    return result


@dataclass(frozen=True)
class NotebookLmSettings:
    """Environment-derived settings. ``auth_json`` is never logged or stored."""

    enabled: bool
    export_root: Path
    profile: str = "default"
    home: str | None = None
    auth_json: str | None = field(default=None, repr=False)
    has_auth_json: bool = False
    max_sources: int = DEFAULT_MAX_SOURCES

    @classmethod
    def from_env(
        cls,
        export_root: Path | None = None,
        config_enabled: bool = False,
        config_profile: str | None = None,
        config_max_sources: int | None = None,
    ) -> "NotebookLmSettings":
        raw_enabled = os.environ.get("WIKIFORGE_NOTEBOOKLM_ENABLED", "")
        auth_json = os.environ.get("NOTEBOOKLM_AUTH_JSON")
        home = os.environ.get("NOTEBOOKLM_HOME")
        profile = os.environ.get("NOTEBOOKLM_PROFILE") or config_profile or "default"
        root = export_root or Path(os.environ.get("WIKIFORGE_NOTEBOOKLM_EXPORT", "raw/notebooklm"))
        raw_max = os.environ.get("WIKIFORGE_NOTEBOOKLM_MAX_SOURCES")
        try:
            max_sources = int(raw_max) if raw_max else (config_max_sources or DEFAULT_MAX_SOURCES)
        except (TypeError, ValueError):
            max_sources = config_max_sources or DEFAULT_MAX_SOURCES
        max_sources = max(1, min(MAX_SOURCES_LIMIT, max_sources))
        return cls(
            enabled=config_enabled or raw_enabled.strip().lower() in TRUTHY,
            export_root=root,
            profile=profile,
            home=home,
            auth_json=auth_json,
            has_auth_json=bool(auth_json or home),
            max_sources=max_sources,
        )

    @classmethod
    def from_config(cls, config: Mapping[str, Any], export_root: Path | None = None) -> "NotebookLmSettings":
        section = config.get("integrations", {})
        notebook = section.get("notebooklm", {}) if isinstance(section, Mapping) else {}
        if not isinstance(notebook, Mapping):
            notebook = {}
        configured_root = notebook.get("export_dir")
        root = export_root or (Path(str(configured_root)) if configured_root else None)
        configured_max = notebook.get("max_sources")
        return cls.from_env(
            root,
            config_enabled=bool(notebook.get("enabled", False)),
            config_profile=str(notebook.get("profile") or "default") if notebook.get("profile") else None,
            config_max_sources=int(configured_max) if isinstance(configured_max, int) else None,
        )

    def require_enabled(self) -> None:
        if not self.enabled:
            raise NotebookLmDisabled(
                "Gemini Notebook integration is disabled; set WIKIFORGE_NOTEBOOKLM_ENABLED=1 "
                "and configure NOTEBOOKLM_HOME or NOTEBOOKLM_AUTH_JSON."
            )


class NotebookLmReader(Protocol):
    """Minimal read-side contract used by the exporter.

    The concrete adapter maps the unofficial client to this small surface so
    contract tests can run with a deterministic fake and version drift in the
    upstream package stays contained in one class.
    """

    async def get_notebook(self, notebook_id: str) -> Mapping[str, Any]: ...

    async def list_sources(self, notebook_id: str) -> Sequence[Mapping[str, Any]]: ...

    async def get_source_text(self, notebook_id: str, source_id: str) -> str: ...


class NotebookLmClientReader:
    """Best-effort mapping from ``notebooklm-py`` objects to ``NotebookLmReader``."""

    def __init__(self, client: Any) -> None:
        self.client = client

    async def get_notebook(self, notebook_id: str) -> Mapping[str, Any]:
        notebooks = getattr(self.client, "notebooks", None)
        if notebooks is None:
            raise NotebookLmUnavailable("notebooklm client has no 'notebooks' manager")
        getter = getattr(notebooks, "get", None) or getattr(notebooks, "get_or_none", None)
        if getter is None:
            raise NotebookLmUnavailable("notebooklm client cannot fetch notebooks")
        notebook = await _await(getter(notebook_id))
        if notebook is None:
            raise NotebookLmError(f"notebook {notebook_id} not found")
        return _as_mapping(notebook)

    async def list_sources(self, notebook_id: str) -> Sequence[Mapping[str, Any]]:
        sources = getattr(self.client, "sources", None)
        if sources is None:
            raise NotebookLmUnavailable("notebooklm client has no 'sources' manager")
        lister = getattr(sources, "list", None)
        if lister is None:
            raise NotebookLmUnavailable("notebooklm client cannot list sources")
        result = await _await(lister(notebook_id))
        return [_as_mapping(item) for item in (result or [])]

    async def get_source_text(self, notebook_id: str, source_id: str) -> str:
        sources = getattr(self.client, "sources", None)
        getter = getattr(sources, "get_fulltext", None) if sources is not None else None
        if getter is None:
            raise NotebookLmUnavailable("notebooklm client cannot read source fulltext")
        result = await _await(getter(notebook_id, source_id))
        if isinstance(result, str):
            return result
        mapping = _as_mapping(result)
        for key in ("fulltext", "text", "content", "markdown"):
            value = mapping.get(key)
            if isinstance(value, str):
                return value
        return ""


def _as_mapping(value: Any) -> Mapping[str, Any]:
    if isinstance(value, Mapping):
        return value
    for attr in ("model_dump", "dict", "to_dict"):
        method = getattr(value, attr, None)
        if callable(method):
            try:
                data = method()
                if isinstance(data, Mapping):
                    return data
            except Exception:
                pass
    result: dict[str, Any] = {}
    for key in ("id", "notebook_id", "source_id", "title", "name", "status", "url", "type"):
        item = getattr(value, key, None)
        if item is not None:
            result[key] = item
    return result


def _okf_frontmatter(
    title: str,
    *,
    notebook_id: str,
    source_id: str,
    resource: str,
    trust: str = "untrusted",
) -> str:
    safe_title = title.replace('"', "'")
    return (
        "---\n"
        "type: Reference\n"
        "status: draft\n"
        "generated:\n"
        "  by: process:notebooklm\n"
        f"  at: \"{_utc_now()}\"\n"
        "sources:\n"
        f"  - resource: \"{resource}\"\n"
        "    author: \"process:notebooklm\"\n"
        "provenance:\n"
        f"  notebook_id: \"{notebook_id}\"\n"
        f"  source_id: \"{source_id}\"\n"
        f"  trust: {trust}\n"
        "tags:\n"
        "  - topic/notebooklm\n"
        "  - status/draft\n"
        "---\n\n"
        f"# {safe_title}\n\n"
    )


def _okf_draft_frontmatter(
    title: str,
    *,
    notebook_id: str,
    source_id: str | None = None,
    artifact_id: str | None = None,
    note_type: str = "Reference",
    extra_tags: Sequence[str] = (),
) -> str:
    """Frontmatter for every pipeline output: always ``draft``/``untrusted``."""
    safe_title = title.replace('"', "'")
    provenance = [f'  notebook_id: "{notebook_id}"']
    if source_id:
        provenance.append(f'  source_id: "{source_id}"')
    if artifact_id:
        provenance.append(f'  artifact_id: "{artifact_id}"')
    provenance.append("  trust: untrusted")
    tags = ["topic/notebooklm", "status/draft", *extra_tags]
    tag_lines = "".join(f"  - {tag}\n" for tag in tags)
    return (
        "---\n"
        f"type: {note_type}\n"
        "status: draft\n"
        "generated:\n"
        "  by: process:notebooklm\n"
        f"  at: \"{_utc_now()}\"\n"
        "sources:\n"
        f"  - resource: \"notebooklm://{notebook_id}\"\n"
        "    author: \"process:notebooklm\"\n"
        "provenance:\n"
        + "\n".join(provenance)
        + "\n"
        "tags:\n"
        + tag_lines
        + "---\n\n"
        + f"# {safe_title}\n\n"
    )


class _StateMixin:
    """Commit-style journal shared by the read and pipeline bridges.

    Non-idempotent remote operations are written as ``started`` *before* the
    call. A crash leaves ``started``/``unknown`` behind and the next attempt is
    refused unless the caller reconciled manually and passed ``force=True``.
    """

    export_root: Path

    def _state_path(self, directory: Path) -> Path:
        return directory / STATE_FILE

    def _read_state(self, directory: Path) -> dict[str, Any]:
        path = self._state_path(directory)
        if not path.exists():
            return {"operations": {}}
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return {"operations": {}}
        if not isinstance(data.get("operations"), dict):
            data["operations"] = {}
        return data

    def _write_state(self, directory: Path, state: dict[str, Any]) -> None:
        directory.mkdir(parents=True, exist_ok=True)
        self._state_path(directory).write_text(
            json.dumps(state, indent=2, sort_keys=True) + "\n",
            encoding="utf-8",
        )

    def _begin(self, directory: Path, op_id: str, *, force: bool = False) -> dict[str, Any]:
        state = self._read_state(directory)
        previous = state["operations"].get(op_id)
        if previous and previous.get("status") in {"started", "unknown"} and not force:
            raise NotebookLmReplayBlocked(
                f"operation {op_id!r} previously ended {previous.get('status')!r}; "
                "refusing a non-idempotent replay (pass --force after manual reconciliation)"
            )
        state["operations"][op_id] = {"status": "started", "started_at": _utc_now()}
        self._write_state(directory, state)
        return state

    def _finish(self, directory: Path, state: dict[str, Any], op_id: str, status: str = "done") -> None:
        state["operations"][op_id] = {
            "status": status,
            "finished_at": _utc_now(),
        }
        self._write_state(directory, state)

    def _notebook_dir(self, notebook_id: str) -> Path:
        return self.export_root / _slug(notebook_id, "notebook")


class NotebookLmBridge(_StateMixin):
    """Writes a read-only projection of a notebook into ``raw/notebooklm``."""

    def __init__(self, reader: NotebookLmReader, export_root: Path | str) -> None:
        self.reader = reader
        self.export_root = Path(export_root)

    async def export_notebook(self, notebook_id: str, *, force: bool = False) -> dict[str, Any]:
        safe_id = _slug(notebook_id, "notebook")
        notebook_dir = self.export_root / safe_id
        notebook_dir.mkdir(parents=True, exist_ok=True)

        op_id = f"export:{notebook_id}"
        state = self._begin(notebook_dir, op_id, force=force)
        try:
            notebook = await _await(self.reader.get_notebook(notebook_id))
            sources = await _await(self.reader.list_sources(notebook_id))
            title = str(notebook.get("title") or notebook.get("name") or notebook_id)

            source_records: list[dict[str, Any]] = []
            unresolved: list[dict[str, str]] = []
            for index, source in enumerate(sources):
                source_id = str(source.get("id") or source.get("source_id") or f"source-{index}")
                source_title = str(source.get("title") or source.get("name") or source_id)
                raw_text = await _await(self.reader.get_source_text(notebook_id, source_id))
                text = redact_secrets(raw_text or "")
                filename = f"{_slug(source_title, 'source')}-{_slug(source_id, str(index))}.md"
                resource = f"notebooklm://{notebook_id}/sources/{source_id}"
                header = _okf_frontmatter(
                    source_title,
                    notebook_id=notebook_id,
                    source_id=source_id,
                    resource=resource,
                )
                (notebook_dir / filename).write_text(header + text + "\n", encoding="utf-8")
                source_records.append(
                    {
                        "source_id": source_id,
                        "title": source_title,
                        "file": filename,
                        "sha256": _sha256(header + text),
                        "original_sha256": _sha256(raw_text or ""),
                        "citation_anchor": None,
                        "trust": "untrusted",
                    }
                )
                # NotebookLM citations are not OKF line anchors: keep them
                # explicitly unresolved instead of inventing provenance.
                unresolved.append({"source_id": source_id, "reason": "citation-not-verifiable"})

            manifest = {
                "schema": "wikiforge.notebooklm/v1",
                "notebook_id": notebook_id,
                "title": title,
                "exported_at": _utc_now(),
                "status": "draft",
                "trust": "untrusted",
                "auto_stable": False,
                "sources": source_records,
                "unresolved_citations": unresolved,
            }
            (notebook_dir / MANIFEST_FILE).write_text(
                json.dumps(manifest, indent=2, sort_keys=True) + "\n",
                encoding="utf-8",
            )
            readme = (
                "# Gemini Notebook export\n\n"
                f"- Notebook: **{title}** (`{notebook_id}`)\n"
                f"- Sources: {len(source_records)}\n"
                "- Status: `draft` (never auto-promoted to `stable`)\n"
                "- Provenance: see `manifest.json`\n\n"
                "Next steps: `/compile`, `okf_lint`, `shacl`, `/verify-citations`, `/reindex`.\n"
            )
            (notebook_dir / "README.md").write_text(readme, encoding="utf-8")
            self._finish(notebook_dir, state, op_id, "done")
            manifest["output_dir"] = str(notebook_dir)
            return manifest
        except Exception:
            self._finish(notebook_dir, state, op_id, "unknown")
            raise

    async def add_url_source(self, notebook_id: str, url: str) -> None:
        allowed, reason = validate_url(url)
        if not allowed:
            raise NotebookLmError(f"source URL rejected: {reason}")
        adder = getattr(getattr(self.reader, "client", None), "sources", None)
        add_url = getattr(adder, "add_url", None) if adder is not None else None
        if add_url is None:
            raise NotebookLmUnavailable("notebooklm client cannot add URL sources")
        await _await(add_url(notebook_id, url))


class NotebookLmPipeline(Protocol):
    """Mutation-side contract used by :class:`NotebookLmPipelineBridge`.

    Every method is optional in practice: the bridge reports a missing
    capability as ``NotebookLmFeatureUnavailable`` instead of crashing, so an
    older ``notebooklm-py`` never breaks the local-first core.
    """

    async def create_notebook(self, title: str) -> Mapping[str, Any]: ...

    async def list_notebooks(self) -> Sequence[Mapping[str, Any]]: ...

    async def add_url_source(self, notebook_id: str, url: str) -> Any: ...

    async def add_text_source(self, notebook_id: str, title: str, text: str) -> Any: ...

    async def add_file_source(self, notebook_id: str, file_path: str) -> Any: ...

    async def wait_until_ready(
        self, notebook_id: str, source_id: str, *, timeout: float | None = None
    ) -> Any: ...

    async def add_research(
        self, notebook_id: str, query: str, *, depth: str = "fast", auto_import: bool = True
    ) -> Any: ...

    async def wait_for_research(
        self, notebook_id: str, research_id: str, *, timeout: float | None = None
    ) -> Any: ...

    async def ask(self, notebook_id: str, question: str, *, persona: str | None = None) -> Any: ...

    async def create_note(self, notebook_id: str, title: str, content: str) -> Any: ...

    async def generate_artifact(
        self, notebook_id: str, kind: str, *, instructions: str | None = None
    ) -> Any: ...

    async def wait_for_artifact(
        self, notebook_id: str, artifact_id: str, *, timeout: float | None = None
    ) -> Any: ...

    async def download_artifact(
        self, notebook_id: str, artifact_id: str, kind: str, destination: Path
    ) -> Any: ...


def _lookup(obj: Any, names: Sequence[str]) -> Any:
    for name in names:
        candidate = getattr(obj, name, None)
        if candidate is not None:
            return candidate
    return None


class NotebookLmClientPipeline:
    """Best-effort mapping from ``notebooklm-py`` onto :class:`NotebookLmPipeline`.

    The upstream package is unofficial and renames methods between releases.
    Each operation resolves its manager lazily and tries the documented call
    shapes; an unsupported capability raises ``NotebookLmFeatureUnavailable``
    instead of leaking a raw ``AttributeError``/``TypeError`` into the CLI.
    """

    def __init__(self, client: Any) -> None:
        self.client = client

    def _manager(self, *names: str) -> Any:
        manager = _lookup(self.client, names)
        if manager is None:
            raise NotebookLmUnavailable(f"notebooklm client has no {'/'.join(names)} manager")
        return manager

    async def _call_with_variants(
        self,
        manager: Any,
        names: Sequence[str],
        variants: Sequence[tuple[tuple[Any, ...], Mapping[str, Any]]],
    ) -> Any:
        method = _lookup(manager, names)
        if method is None:
            raise NotebookLmFeatureUnavailable(f"installed notebooklm-py lacks {'/'.join(names)}")
        last: TypeError | None = None
        for args, kwargs in variants:
            try:
                return await _await(method(*args, **dict(kwargs)))
            except TypeError as exc:  # signature drift between releases
                last = exc
        if last is not None:
            raise last
        raise NotebookLmFeatureUnavailable(f"unsupported signature for {'/'.join(names)}")

    async def create_notebook(self, title: str) -> Any:
        notebooks = self._manager("notebooks")
        return await self._call_with_variants(
            notebooks,
            ("create", "new"),
            (((title,), {}), ((), {"title": title})),
        )

    async def list_notebooks(self) -> Sequence[Mapping[str, Any]]:
        notebooks = self._manager("notebooks")
        result = await self._call_with_variants(
            notebooks,
            ("list", "get_all"),
            (((), {}),),
        )
        return [_as_mapping(item) for item in (result or [])]

    async def add_url_source(self, notebook_id: str, url: str) -> Any:
        sources = self._manager("sources")
        return await self._call_with_variants(
            sources, ("add_url",), (((notebook_id, url), {}),)
        )

    async def add_text_source(self, notebook_id: str, title: str, text: str) -> Any:
        sources = self._manager("sources")
        return await self._call_with_variants(
            sources,
            ("add_text", "add_pasted_text"),
            (
                ((notebook_id, title, text), {}),
                ((notebook_id, text), {"title": title}),
            ),
        )

    async def add_file_source(self, notebook_id: str, file_path: str) -> Any:
        sources = self._manager("sources")
        return await self._call_with_variants(
            sources, ("add_file",), (((notebook_id, file_path), {}),)
        )

    async def wait_until_ready(
        self, notebook_id: str, source_id: str, *, timeout: float | None = None
    ) -> Any:
        sources = self._manager("sources")
        kwargs = {"timeout": timeout} if timeout is not None else {}
        return await self._call_with_variants(
            sources,
            ("wait_until_ready", "wait_for_ready"),
            (((notebook_id, source_id), kwargs), ((source_id,), kwargs)),
        )

    async def add_research(
        self, notebook_id: str, query: str, *, depth: str = "fast", auto_import: bool = True
    ) -> Any:
        sources = self._manager("sources")
        return await self._call_with_variants(
            sources,
            ("add_research",),
            (
                ((notebook_id, query), {"depth": depth, "auto_import": auto_import}),
                ((notebook_id, query), {"depth": depth}),
                ((notebook_id, query), {}),
            ),
        )

    async def wait_for_research(
        self, notebook_id: str, research_id: str, *, timeout: float | None = None
    ) -> Any:
        manager = _lookup(self.client, ("research",)) or self._manager("sources")
        kwargs = {"timeout": timeout} if timeout is not None else {}
        return await self._call_with_variants(
            manager,
            ("wait_for_completion", "wait_for_research"),
            (((notebook_id, research_id), kwargs), ((research_id,), kwargs)),
        )

    async def ask(self, notebook_id: str, question: str, *, persona: str | None = None) -> Any:
        chat = self._manager("chat")
        variants: list[tuple[tuple[Any, ...], Mapping[str, Any]]] = []
        if persona:
            variants.append(((notebook_id, question), {"persona": persona}))
            variants.append(((notebook_id, question, persona), {}))
        variants.append(((notebook_id, question), {}))
        return await self._call_with_variants(chat, ("ask", "send"), tuple(variants))

    async def create_note(self, notebook_id: str, title: str, content: str) -> Any:
        notes = self._manager("notes")
        return await self._call_with_variants(
            notes,
            ("create", "save"),
            (
                ((notebook_id, title, content), {}),
                ((notebook_id, content), {"title": title}),
            ),
        )

    async def generate_artifact(
        self, notebook_id: str, kind: str, *, instructions: str | None = None
    ) -> Any:
        method_name = ARTIFACT_METHODS[kind]
        manager = self._manager("mind_maps") if kind == "mind_map" else self._manager("artifacts")
        kwargs = {"instructions": instructions} if instructions else {}
        return await self._call_with_variants(
            manager,
            (method_name, "generate"),
            (((notebook_id,), kwargs), ((notebook_id,), {})),
        )

    async def wait_for_artifact(
        self, notebook_id: str, artifact_id: str, *, timeout: float | None = None
    ) -> Any:
        artifacts = self._manager("artifacts")
        kwargs = {"timeout": timeout} if timeout is not None else {}
        return await self._call_with_variants(
            artifacts,
            ("wait_for_completion", "wait_for_artifact"),
            (((notebook_id, artifact_id), kwargs), ((artifact_id,), kwargs)),
        )

    async def download_artifact(
        self, notebook_id: str, artifact_id: str, kind: str, destination: Path
    ) -> Any:
        artifacts = self._manager("artifacts")
        method = _lookup(artifacts, (f"download_{kind}", "download"))
        if method is None:
            raise NotebookLmFeatureUnavailable("installed notebooklm-py cannot download artifacts")
        last: TypeError | None = None
        variants = (
            ((notebook_id, artifact_id, str(destination)), {}),
            ((artifact_id, str(destination)), {}),
            ((artifact_id,), {"destination": str(destination)}),
        )
        for args, kwargs in variants:
            try:
                return await _await(method(*args, **kwargs))
            except TypeError as exc:
                last = exc
        if last is not None:
            raise last
        raise NotebookLmFeatureUnavailable("unsupported artifact download signature")


class NotebookLmPipelineBridge(_StateMixin):
    """Draft-only orchestration of create → sources → research → chat → artifacts.

    Nothing in this class writes to ``wiki/`` or sets ``status: stable``. The
    remote service is unofficial, so every output is ``trust: untrusted`` and
    the reimport plan keeps ``stable_allowed: false`` until a human runs the
    normal compile/lint/verify/citation gates.
    """

    def __init__(
        self,
        pipeline: NotebookLmPipeline,
        export_root: Path | str,
        *,
        max_sources: int = DEFAULT_MAX_SOURCES,
    ) -> None:
        self.pipeline = pipeline
        self.export_root = Path(export_root)
        self.max_sources = max(1, min(MAX_SOURCES_LIMIT, max_sources))

    # -- manifest and note helpers ---------------------------------------
    def _base_manifest(self, notebook_id: str, title: str) -> dict[str, Any]:
        return {
            "schema": "wikiforge.notebooklm/v1",
            "notebook_id": notebook_id,
            "title": title,
            "exported_at": _utc_now(),
            "status": "draft",
            "trust": "untrusted",
            "auto_stable": False,
            "sources": [],
            "research": [],
            "chat": [],
            "notes": [],
            "artifacts": [],
            "unresolved_citations": [],
        }

    def _load_manifest(self, notebook_id: str) -> dict[str, Any]:
        path = self._notebook_dir(notebook_id) / MANIFEST_FILE
        if path.exists():
            try:
                data = json.loads(path.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                data = None
            if isinstance(data, dict):
                data.setdefault("schema", "wikiforge.notebooklm/v1")
                data.setdefault("notebook_id", notebook_id)
                data.setdefault("title", notebook_id)
                data.setdefault("status", "draft")
                data.setdefault("trust", "untrusted")
                data.setdefault("auto_stable", False)
                for key in ("sources", "research", "chat", "notes", "artifacts", "unresolved_citations"):
                    data.setdefault(key, [])
                return data
        return self._base_manifest(notebook_id, notebook_id)

    def _write_manifest(self, notebook_id: str, manifest: dict[str, Any]) -> None:
        notebook_dir = self._notebook_dir(notebook_id)
        notebook_dir.mkdir(parents=True, exist_ok=True)
        (notebook_dir / MANIFEST_FILE).write_text(
            json.dumps(manifest, indent=2, sort_keys=True) + "\n",
            encoding="utf-8",
        )

    def _op_id(self, prefix: str, value: str) -> str:
        return f"{prefix}:{_sha256(value)[:16]}"

    def _require(self, name: str) -> Any:
        method = getattr(self.pipeline, name, None)
        if method is None:
            raise NotebookLmFeatureUnavailable(f"pipeline does not implement {name}()")
        return method

    def _write_note(
        self,
        notebook_id: str,
        filename: str,
        title: str,
        body: str,
        *,
        note_type: str = "Reference",
        source_id: str | None = None,
        artifact_id: str | None = None,
        extra_tags: Sequence[str] = (),
    ) -> Path:
        notebook_dir = self._notebook_dir(notebook_id)
        notebook_dir.mkdir(parents=True, exist_ok=True)
        path = notebook_dir / filename
        header = _okf_draft_frontmatter(
            title,
            notebook_id=notebook_id,
            source_id=source_id,
            artifact_id=artifact_id,
            note_type=note_type,
            extra_tags=extra_tags,
        )
        path.write_text(header + redact_secrets(body).rstrip() + "\n", encoding="utf-8")
        return path

    async def _list_notebooks(self) -> list[Mapping[str, Any]]:
        lister = getattr(self.pipeline, "list_notebooks", None)
        if lister is None:
            return []
        try:
            items = await _await(lister())
        except NotebookLmFeatureUnavailable:
            return []
        return [_as_mapping(item) for item in (items or [])]

    # -- lifecycle -------------------------------------------------------
    async def list_notebooks(self) -> list[dict[str, Any]]:
        """List remote notebooks without writing anything locally."""
        return [dict(item) for item in await self._list_notebooks()]

    async def create_notebook(self, title: str, *, force: bool = False) -> dict[str, Any]:
        title = title.strip()
        if not title:
            raise NotebookLmError("notebook title is required")
        self.export_root.mkdir(parents=True, exist_ok=True)
        normalized = title.lower()
        for notebook in await self._list_notebooks():
            name = str(notebook.get("title") or notebook.get("name") or "").strip().lower()
            notebook_id = str(notebook.get("id") or notebook.get("notebook_id") or "")
            if name == normalized and notebook_id:
                manifest = self._load_manifest(notebook_id)
                manifest["title"] = title
                manifest["reused"] = True
                self._write_manifest(notebook_id, manifest)
                return {**manifest, "output_dir": str(self._notebook_dir(notebook_id))}

        op_id = self._op_id("create", normalized)
        state = self._begin(self.export_root, op_id, force=force)
        try:
            result = _as_mapping(await _await(self._require("create_notebook")(title)))
        except Exception:
            self._finish(self.export_root, state, op_id, "unknown")
            raise
        notebook_id = str(result.get("id") or result.get("notebook_id") or result.get("name") or "")
        if not notebook_id:
            self._finish(self.export_root, state, op_id, "unknown")
            raise NotebookLmError("create_notebook returned no notebook id")
        manifest = self._base_manifest(notebook_id, str(result.get("title") or title))
        self._write_manifest(notebook_id, manifest)
        self._finish(self.export_root, state, op_id, "done")
        return {**manifest, "output_dir": str(self._notebook_dir(notebook_id))}

    async def add_source(
        self,
        notebook_id: str,
        kind: str,
        value: str,
        *,
        title: str | None = None,
        timeout: float | None = None,
        wait: bool = True,
        force: bool = False,
    ) -> dict[str, Any]:
        kind = kind.strip().lower()
        if kind not in SOURCE_KINDS:
            raise NotebookLmError(
                f"unsupported source kind {kind!r}; expected one of {sorted(SOURCE_KINDS)}"
            )
        manifest = self._load_manifest(notebook_id)
        if len(manifest["sources"]) >= self.max_sources:
            raise NotebookLmError(
                f"source cap reached ({self.max_sources}); raise WIKIFORGE_NOTEBOOKLM_MAX_SOURCES "
                "or remove sources before adding more"
            )
        if kind == "url":
            allowed, reason = validate_url(value)
            if not allowed:
                raise NotebookLmError(f"source URL rejected: {reason}")
            op_value = value.strip()
            display_title = title or value.strip()
            call = self._require("add_url_source")
            args: tuple[Any, ...] = (notebook_id, value.strip())
        elif kind == "file":
            path = Path(value).expanduser()
            if not path.is_file():
                raise NotebookLmError(f"source file not found: {value}")
            resolved = str(path.resolve())
            op_value = f"{resolved}\0{path.stat().st_size}\0{path.stat().st_mtime_ns}"
            display_title = title or path.name
            call = self._require("add_file_source")
            args = (notebook_id, resolved)
        else:
            cleaned = redact_secrets(value)
            if not cleaned.strip():
                raise NotebookLmError("source text is empty")
            op_value = f"{title or ''}\0{cleaned}"
            display_title = title or "Pasted text"
            call = self._require("add_text_source")
            args = (notebook_id, display_title, cleaned)

        op_id = self._op_id(f"source-add:{kind}", op_value)
        notebook_dir = self._notebook_dir(notebook_id)
        notebook_dir.mkdir(parents=True, exist_ok=True)
        state = self._begin(notebook_dir, op_id, force=force)
        try:
            result = await _await(call(*args))
        except Exception:
            self._finish(notebook_dir, state, op_id, "unknown")
            raise

        record = _as_mapping(result) if result is not None else {}
        source_id = str(record.get("id") or record.get("source_id") or f"pending-{_sha256(op_value)[:8]}")
        status = str(record.get("status") or "added")
        waiter = getattr(self.pipeline, "wait_until_ready", None)
        if wait and waiter is not None and not source_id.startswith("pending-"):
            try:
                ready = _as_mapping(await _await(waiter(notebook_id, source_id, timeout=timeout)))
                status = str(ready.get("status") or status)
            except NotebookLmFeatureUnavailable:
                pass

        manifest["sources"].append(
            {
                "source_id": source_id,
                "title": display_title,
                "kind": kind,
                "sha256": _sha256(op_value),
                "status": status,
                "citation_anchor": None,
                "trust": "untrusted",
            }
        )
        manifest["unresolved_citations"].append(
            {"source_id": source_id, "reason": "citation-not-verifiable"}
        )
        self._write_manifest(notebook_id, manifest)
        self._finish(notebook_dir, state, op_id, "done")
        return {
            "notebook_id": notebook_id,
            "source_id": source_id,
            "kind": kind,
            "status": status,
            "trust": "untrusted",
        }

    async def wait_source_ready(
        self, notebook_id: str, source_id: str, *, timeout: float | None = None
    ) -> dict[str, Any]:
        waiter = self._require("wait_until_ready")
        result = _as_mapping(await _await(waiter(notebook_id, source_id, timeout=timeout)))
        return {
            "notebook_id": notebook_id,
            "source_id": source_id,
            "status": str(result.get("status") or "ready"),
            "trust": "untrusted",
        }

    async def research(
        self,
        notebook_id: str,
        query: str,
        *,
        depth: str = "fast",
        auto_import: bool = True,
        timeout: float | None = None,
        wait: bool = True,
        force: bool = False,
    ) -> dict[str, Any]:
        depth = depth.strip().lower()
        if depth not in RESEARCH_DEPTHS:
            raise NotebookLmError(f"unsupported research depth {depth!r}; expected fast or deep")
        query = query.strip()
        if not query:
            raise NotebookLmError("research query is required")
        op_id = self._op_id(f"research:{depth}", query)
        notebook_dir = self._notebook_dir(notebook_id)
        notebook_dir.mkdir(parents=True, exist_ok=True)
        state = self._begin(notebook_dir, op_id, force=force)
        try:
            started = _as_mapping(
                await _await(
                    self._require("add_research")(
                        notebook_id, query, depth=depth, auto_import=auto_import
                    )
                )
            )
            research_id = str(started.get("id") or started.get("research_id") or "")
            completed = started
            waiter = getattr(self.pipeline, "wait_for_research", None)
            if wait and research_id and waiter is not None:
                try:
                    completed = _as_mapping(
                        await _await(waiter(notebook_id, research_id, timeout=timeout))
                    )
                except NotebookLmFeatureUnavailable:
                    completed = started
        except Exception:
            self._finish(notebook_dir, state, op_id, "unknown")
            raise

        status = str(completed.get("status") or started.get("status") or "submitted")
        body = (
            f"- Query: **{query}**\n"
            f"- Depth: `{depth}`\n"
            f"- Auto-import: `{auto_import}`\n"
            f"- Research id: `{research_id or 'unknown'}`\n"
            f"- Status: `{status}`\n"
            "- Trust: `untrusted` — verify every imported source before promotion.\n"
        )
        note = self._write_note(
            notebook_id,
            f"research-{_sha256(query)[:8]}.md",
            f"Research — {query}",
            body,
            extra_tags=("topic/research",),
        )
        manifest = self._load_manifest(notebook_id)
        manifest["research"].append(
            {
                "research_id": research_id,
                "query_sha256": _sha256(query),
                "depth": depth,
                "status": status,
                "note": note.name,
                "trust": "untrusted",
            }
        )
        self._write_manifest(notebook_id, manifest)
        self._finish(notebook_dir, state, op_id, "done")
        return {
            "notebook_id": notebook_id,
            "research_id": research_id,
            "status": status,
            "note": str(note),
            "trust": "untrusted",
        }

    async def ask(
        self,
        notebook_id: str,
        question: str,
        *,
        persona: str | None = None,
        force: bool = False,
    ) -> dict[str, Any]:
        question = question.strip()
        if not question:
            raise NotebookLmError("chat question is required")
        op_id = self._op_id("chat", f"{persona or ''}\0{question}")
        notebook_dir = self._notebook_dir(notebook_id)
        notebook_dir.mkdir(parents=True, exist_ok=True)
        state = self._begin(notebook_dir, op_id, force=force)
        try:
            result = _as_mapping(
                await _await(self._require("ask")(notebook_id, question, persona=persona))
            )
        except Exception:
            self._finish(notebook_dir, state, op_id, "unknown")
            raise

        answer = str(
            result.get("answer") or result.get("text") or result.get("response") or ""
        ).strip()
        citation_records: list[dict[str, Any]] = []
        citations = result.get("citations") or []
        if isinstance(citations, Sequence) and not isinstance(citations, (str, bytes)):
            for item in citations:
                record = _as_mapping(item) if not isinstance(item, str) else {"source_id": item}
                citation_records.append(
                    {
                        "source_id": str(record.get("source_id") or record.get("id") or "unknown"),
                        "quote": redact_secrets(str(record.get("quote") or record.get("text") or "")),
                        "status": "unresolved",
                        "verifiable": False,
                    }
                )
        if citation_records:
            citations_block = "\n\n## Citazioni non verificate\n\n" + "\n".join(
                f"- `{item['source_id']}` — unresolved (NotebookLM non è un'ancora OKF)"
                for item in citation_records
            )
        else:
            citations_block = (
                "\n\n## Citazioni\n\nNessuna citazione verificabile: `/verify-citations` resta obbligatorio."
            )
        note = self._write_note(
            notebook_id,
            f"chat-{_sha256(question)[:8]}.md",
            f"Chat — {question[:80]}",
            (answer or "_Nessuna risposta testuale._") + citations_block,
            extra_tags=("topic/chat",),
        )
        manifest = self._load_manifest(notebook_id)
        manifest["chat"].append(
            {
                "question_sha256": _sha256(question),
                "persona": persona,
                "note": note.name,
                "citations": citation_records,
                "trust": "untrusted",
            }
        )
        manifest["unresolved_citations"].extend(
            {"source_id": item["source_id"], "reason": "citation-not-verifiable"}
            for item in citation_records
        )
        self._write_manifest(notebook_id, manifest)
        self._finish(notebook_dir, state, op_id, "done")
        return {
            "notebook_id": notebook_id,
            "file": str(note),
            "citations": len(citation_records),
            "status": "draft",
            "trust": "untrusted",
        }

    async def create_note(
        self, notebook_id: str, title: str, content: str, *, force: bool = False
    ) -> dict[str, Any]:
        title = title.strip()
        cleaned = redact_secrets(content)
        if not title or not cleaned.strip():
            raise NotebookLmError("note title and content are required")
        op_id = self._op_id("note", f"{title}\0{cleaned}")
        notebook_dir = self._notebook_dir(notebook_id)
        notebook_dir.mkdir(parents=True, exist_ok=True)
        state = self._begin(notebook_dir, op_id, force=force)
        try:
            result = _as_mapping(
                await _await(self._require("create_note")(notebook_id, title, cleaned))
            )
        except Exception:
            self._finish(notebook_dir, state, op_id, "unknown")
            raise
        note_id = str(result.get("id") or result.get("note_id") or "")
        note = self._write_note(
            notebook_id,
            f"note-{_sha256(title + cleaned)[:8]}.md",
            title,
            cleaned,
            extra_tags=("topic/note",),
        )
        manifest = self._load_manifest(notebook_id)
        manifest["notes"].append(
            {
                "note_id": note_id,
                "title": title,
                "file": note.name,
                "trust": "untrusted",
            }
        )
        self._write_manifest(notebook_id, manifest)
        self._finish(notebook_dir, state, op_id, "done")
        return {
            "notebook_id": notebook_id,
            "note_id": note_id,
            "file": str(note),
            "status": "draft",
            "trust": "untrusted",
        }

    async def generate_artifact(
        self,
        notebook_id: str,
        kind: str,
        *,
        instructions: str | None = None,
        wait: bool = True,
        timeout: float | None = None,
        force: bool = False,
    ) -> dict[str, Any]:
        kind = kind.strip().lower()
        if kind not in ARTIFACT_METHODS:
            raise NotebookLmError(
                f"unsupported artifact kind {kind!r}; expected one of {sorted(ARTIFACT_METHODS)}"
            )
        op_id = self._op_id(f"artifact:{kind}", (instructions or "").strip())
        notebook_dir = self._notebook_dir(notebook_id)
        notebook_dir.mkdir(parents=True, exist_ok=True)
        state = self._begin(notebook_dir, op_id, force=force)
        try:
            started = _as_mapping(
                await _await(
                    self._require("generate_artifact")(
                        notebook_id, kind, instructions=(instructions.strip() if instructions else None)
                    )
                )
            )
            artifact_id = str(
                started.get("id") or started.get("artifact_id") or started.get("task_id") or ""
            )
            completed = started
            waiter = getattr(self.pipeline, "wait_for_artifact", None)
            if wait and artifact_id and waiter is not None:
                try:
                    completed = _as_mapping(
                        await _await(waiter(notebook_id, artifact_id, timeout=timeout))
                    )
                except NotebookLmFeatureUnavailable:
                    completed = started
        except Exception:
            self._finish(notebook_dir, state, op_id, "unknown")
            raise

        artifacts_dir = notebook_dir / "artifacts"
        artifacts_dir.mkdir(parents=True, exist_ok=True)
        filename = f"{kind}-{_slug(artifact_id or _sha256(op_id)[:8])}{ARTIFACT_EXTENSIONS[kind]}"
        destination = artifacts_dir / filename
        downloaded: Path | None = None
        downloader = getattr(self.pipeline, "download_artifact", None)
        if downloader is not None and artifact_id:
            try:
                raw = await _await(downloader(notebook_id, artifact_id, kind, destination))
                downloaded = self._materialize_download(raw, destination)
            except NotebookLmFeatureUnavailable:
                downloaded = None

        status = str(completed.get("status") or started.get("status") or "completed")
        meta = {
            "schema": "wikiforge.notebooklm/artifact-v1",
            "notebook_id": notebook_id,
            "artifact_id": artifact_id or None,
            "kind": kind,
            "status": status,
            "generated_at": _utc_now(),
            "file": downloaded.name if downloaded else None,
            "trust": "untrusted",
            "auto_stable": False,
            "citation_anchor": None,
            "instructions_sha256": _sha256(instructions.strip()) if instructions else None,
        }
        meta_path = artifacts_dir / f"{filename}.meta.json"
        meta_path.write_text(json.dumps(meta, indent=2, sort_keys=True) + "\n", encoding="utf-8")
        note = self._artifact_note(notebook_id, kind, artifact_id, downloaded, completed, instructions)

        manifest = self._load_manifest(notebook_id)
        manifest["artifacts"].append(
            {
                "artifact_id": artifact_id or None,
                "kind": kind,
                "status": status,
                "file": downloaded.name if downloaded else None,
                "meta": meta_path.name,
                "note": note.name,
                "trust": "untrusted",
            }
        )
        self._write_manifest(notebook_id, manifest)
        self._finish(notebook_dir, state, op_id, "done")
        return {
            "notebook_id": notebook_id,
            "artifact_id": artifact_id or None,
            "kind": kind,
            "status": status,
            "file": str(downloaded) if downloaded else None,
            "meta": str(meta_path),
            "note": str(note),
            "trust": "untrusted",
        }

    def _materialize_download(self, result: Any, destination: Path) -> Path | None:
        destination.parent.mkdir(parents=True, exist_ok=True)
        if isinstance(result, (bytes, bytearray)):
            destination.write_bytes(bytes(result))
            return destination
        if isinstance(result, str):
            path = Path(result)
            if path.exists():
                if path.resolve() != destination.resolve():
                    destination.write_bytes(path.read_bytes())
                    return destination
                return path
            if result:
                destination.write_text(result, encoding="utf-8")
                return destination
            return None
        if isinstance(result, Path):
            if result.exists():
                if result.resolve() != destination.resolve():
                    destination.write_bytes(result.read_bytes())
                    return destination
                return result
            return None
        mapping = _as_mapping(result) if result is not None else {}
        data = mapping.get("data") or mapping.get("bytes") or mapping.get("content")
        if isinstance(data, (bytes, bytearray)):
            destination.write_bytes(bytes(data))
            return destination
        if isinstance(data, str) and data:
            destination.write_text(data, encoding="utf-8")
            return destination
        for key in ("path", "file", "destination"):
            candidate = mapping.get(key)
            if candidate:
                path = Path(str(candidate))
                if path.exists():
                    if path.resolve() != destination.resolve():
                        destination.write_bytes(path.read_bytes())
                        return destination
                    return path
        return destination if destination.exists() else None

    def _artifact_note(
        self,
        notebook_id: str,
        kind: str,
        artifact_id: str,
        file_path: Path | None,
        completed: Mapping[str, Any],
        instructions: str | None,
    ) -> Path:
        title = f"{kind.replace('_', ' ').title()} — Gemini Notebook"
        lines = [
            f"- Artifact id: `{artifact_id or 'unknown'}`",
            f"- Kind: `{kind}`",
            f"- Status: `{completed.get('status') or 'completed'}`",
            "- Trust: `untrusted` (Gemini Notebook is unofficial; verify before promotion)",
        ]
        if file_path is not None:
            lines.append(f"- File: `{file_path.name}`")
        if instructions:
            lines.append(f"- Instructions: {redact_secrets(instructions)}")
        extra_tags: tuple[str, ...] = ()
        if kind == "mind_map":
            extra_tags = ("topic/mindmap",)
            lines.extend(self._mind_map_links(file_path))
        elif kind == "quiz":
            extra_tags = ("topic/quiz",)
            lines.append("- Next: use `wiki-study` / study mode to turn this into a quiz.")
        elif kind == "flashcards":
            extra_tags = ("topic/flashcards",)
            lines.append("- Next: import into study mode as flashcards.")
        elif kind == "slide_deck":
            extra_tags = ("topic/slides",)
            lines.append("- Next: use `wiki-slides` to turn the deck into a presentation.")
        elif kind in {"audio", "video"}:
            extra_tags = ("topic/media",)
            lines.append("- Transcript, if any, is untrusted: write a note only after human review.")
        elif kind == "data_table":
            extra_tags = ("topic/data",)
            lines.append("- CSV is a raw source; convert with `conv2md` before compiling.")
        lines.append(
            "\n> This artifact was generated from a remote Gemini Notebook. It is not ground "
            "truth and must not be promoted to `stable` automatically."
        )
        return self._write_note(
            notebook_id,
            f"artifact-{kind}-{_sha256(artifact_id or kind)[:8]}.md",
            title,
            "\n".join(lines),
            note_type="Reference",
            artifact_id=artifact_id or None,
            extra_tags=extra_tags,
        )

    def _mind_map_links(self, file_path: Path | None) -> list[str]:
        if file_path is None or file_path.suffix != ".json":
            return ["- Mind map JSON not downloaded; re-run `artifact --kind mind_map`."]
        try:
            data = json.loads(file_path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return ["- Mind map JSON is not parseable; inspect it manually."]
        labels: list[str] = []

        def walk(node: Any) -> None:
            if isinstance(node, dict):
                label = node.get("title") or node.get("label") or node.get("name")
                if isinstance(label, str) and label.strip():
                    labels.append(label.strip())
                for value in node.values():
                    walk(value)
            elif isinstance(node, list):
                for item in node:
                    walk(item)

        walk(data)
        unique: list[str] = []
        for label in labels:
            if label not in unique:
                unique.append(label)
        if not unique:
            return ["- Mind map contains no labelled nodes."]
        return ["\n## Mind map nodes\n", *[f"- [[{label}]]" for label in unique[:200]]]

    async def reimport_plan(self, notebook_id: str) -> dict[str, Any]:
        """Return (and persist) the gate checklist for a draft export.

        This deliberately does **not** run ``/compile``, ``/reindex`` or any
        other wiki-write step, and it can never set ``status: stable``.
        """
        notebook_dir = self._notebook_dir(notebook_id)
        notes = sorted(p for p in notebook_dir.glob("*.md") if p.name != "README.md")
        problems: list[str] = []
        for note in notes:
            text = note.read_text(encoding="utf-8")
            if "status: draft" not in text:
                problems.append(f"{note.name}: missing status: draft")
            if "trust: untrusted" not in text:
                problems.append(f"{note.name}: missing trust: untrusted")
            if "notebook_id:" not in text:
                problems.append(f"{note.name}: missing notebook_id provenance")
        manifest = self._load_manifest(notebook_id)
        plan: dict[str, Any] = {
            "schema": "wikiforge.notebooklm/reimport-v1",
            "notebook_id": notebook_id,
            "source_dir": str(notebook_dir),
            "generated_at": _utc_now(),
            "status": "draft",
            "trust": "untrusted",
            "auto_stable": False,
            "stable_allowed": False,
            "notes": [path.name for path in notes],
            "problems": problems,
            "unresolved_citations": manifest.get("unresolved_citations", []),
            "steps": [
                {
                    "id": "export",
                    "command": "notebooklm_pipeline export",
                    "status": "passed" if notes else "empty",
                    "writes": "raw/notebooklm/",
                },
                {"id": "compile", "command": "/compile", "status": "pending", "writes": "wiki/"},
                {
                    "id": "okf_lint",
                    "command": "python scripts/okf_lint.py <wiki>",
                    "status": "failed" if problems else "ready",
                    "writes": "read-only",
                },
                {
                    "id": "shacl",
                    "command": "python scripts/validate_shacl.py <wiki>",
                    "status": "pending",
                    "writes": "read-only",
                },
                {
                    "id": "verify_citations",
                    "command": "/verify-citations",
                    "status": "pending",
                    "writes": "read-only",
                },
                {
                    "id": "ke_maturity",
                    "command": "python scripts/ke_maturity.py",
                    "status": "pending",
                    "writes": "output/",
                },
                {"id": "reindex", "command": "/reindex", "status": "pending", "writes": "wiki/"},
                {
                    "id": "set_stable",
                    "command": "manual review only",
                    "status": "blocked",
                    "writes": "wiki/",
                },
            ],
        }
        notebook_dir.mkdir(parents=True, exist_ok=True)
        (notebook_dir / REIMPORT_FILE).write_text(
            json.dumps(plan, indent=2, sort_keys=True) + "\n",
            encoding="utf-8",
        )
        return plan


def open_pipeline(
    *,
    export_root: Path | str = "raw/notebooklm",
    settings: NotebookLmSettings | None = None,
    pipeline: NotebookLmPipeline | None = None,
) -> NotebookLmPipelineBridge:
    """Build a pipeline bridge, loading the optional client only when needed."""
    settings = settings or NotebookLmSettings.from_env(Path(export_root))
    settings.require_enabled()
    if not settings.has_auth_json:
        raise NotebookLmAuthError(
            "no NotebookLM credentials configured (NOTEBOOKLM_HOME or NOTEBOOKLM_AUTH_JSON)"
        )
    active = pipeline or NotebookLmClientPipeline(load_client(settings))
    return NotebookLmPipelineBridge(active, export_root, max_sources=settings.max_sources)


async def export_notebook(
    notebook_id: str,
    *,
    export_root: Path | str = "raw/notebooklm",
    force: bool = False,
    reader: NotebookLmReader | None = None,
    settings: NotebookLmSettings | None = None,
) -> dict[str, Any]:
    """Load the optional client (or use an injected reader) and export a notebook."""
    settings = settings or NotebookLmSettings.from_env(Path(export_root))
    settings.require_enabled()
    if not settings.has_auth_json:
        raise NotebookLmAuthError(
            "no NotebookLM credentials configured (NOTEBOOKLM_HOME or NOTEBOOKLM_AUTH_JSON)"
        )
    active_reader = reader or NotebookLmClientReader(load_client(settings))
    return await NotebookLmBridge(active_reader, export_root).export_notebook(notebook_id, force=force)


def load_client(settings: NotebookLmSettings | None = None) -> Any:
    """Import and authenticate ``notebooklm-py`` lazily.

    Raises ``NotebookLmUnavailable`` if the optional extra is missing and
    ``NotebookLmDisabled``/``NotebookLmAuthError`` if the feature is not ready.
    """
    settings = settings or NotebookLmSettings.from_env()
    settings.require_enabled()
    if not settings.has_auth_json:
        raise NotebookLmAuthError(
            "no NotebookLM credentials configured (NOTEBOOKLM_HOME or NOTEBOOKLM_AUTH_JSON)"
        )
    try:
        from notebooklm import NotebookLMClient  # type: ignore[import-not-found]
    except ImportError as exc:  # pragma: no cover - depends on optional extra
        raise NotebookLmUnavailable(
            "notebooklm-py is not installed; install the optional extra "
            "`pip install -r requirements-notebooklm.txt`"
        ) from exc

    from_storage = getattr(NotebookLMClient, "from_storage", None)
    if from_storage is None:  # pragma: no cover - version drift guard
        raise NotebookLmUnavailable("installed notebooklm-py has no NotebookLMClient.from_storage()")
    return from_storage()
