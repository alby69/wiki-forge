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

TRUTHY = {"1", "true", "yes", "on"}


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

    @classmethod
    def from_env(
        cls,
        export_root: Path | None = None,
        config_enabled: bool = False,
        config_profile: str | None = None,
    ) -> "NotebookLmSettings":
        raw_enabled = os.environ.get("WIKIFORGE_NOTEBOOKLM_ENABLED", "")
        auth_json = os.environ.get("NOTEBOOKLM_AUTH_JSON")
        home = os.environ.get("NOTEBOOKLM_HOME")
        profile = os.environ.get("NOTEBOOKLM_PROFILE") or config_profile or "default"
        root = export_root or Path(os.environ.get("WIKIFORGE_NOTEBOOKLM_EXPORT", "raw/notebooklm"))
        return cls(
            enabled=config_enabled or raw_enabled.strip().lower() in TRUTHY,
            export_root=root,
            profile=profile,
            home=home,
            auth_json=auth_json,
            has_auth_json=bool(auth_json or home),
        )

    @classmethod
    def from_config(cls, config: Mapping[str, Any], export_root: Path | None = None) -> "NotebookLmSettings":
        section = config.get("integrations", {})
        notebook = section.get("notebooklm", {}) if isinstance(section, Mapping) else {}
        if not isinstance(notebook, Mapping):
            notebook = {}
        configured_root = notebook.get("export_dir")
        root = export_root or (Path(str(configured_root)) if configured_root else None)
        return cls.from_env(
            root,
            config_enabled=bool(notebook.get("enabled", False)),
            config_profile=str(notebook.get("profile") or "default") if notebook.get("profile") else None,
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


class NotebookLmBridge:
    """Writes a read-only projection of a notebook into ``raw/notebooklm``."""

    def __init__(self, reader: NotebookLmReader, export_root: Path | str) -> None:
        self.reader = reader
        self.export_root = Path(export_root)

    def _state_path(self, notebook_dir: Path) -> Path:
        return notebook_dir / STATE_FILE

    def _read_state(self, notebook_dir: Path) -> dict[str, Any]:
        path = self._state_path(notebook_dir)
        if not path.exists():
            return {"operations": {}}
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return {"operations": {}}
        if not isinstance(data.get("operations"), dict):
            data["operations"] = {}
        return data

    def _write_state(self, notebook_dir: Path, state: dict[str, Any]) -> None:
        notebook_dir.mkdir(parents=True, exist_ok=True)
        self._state_path(notebook_dir).write_text(
            json.dumps(state, indent=2, sort_keys=True) + "\n",
            encoding="utf-8",
        )

    def _begin(self, notebook_dir: Path, op_id: str, *, force: bool = False) -> dict[str, Any]:
        state = self._read_state(notebook_dir)
        previous = state["operations"].get(op_id)
        if previous and previous.get("status") in {"started", "unknown"} and not force:
            raise NotebookLmReplayBlocked(
                f"operation {op_id!r} previously ended {previous.get('status')!r}; "
                "refusing a non-idempotent replay (pass --force after manual reconciliation)"
            )
        state["operations"][op_id] = {"status": "started", "started_at": _utc_now()}
        self._write_state(notebook_dir, state)
        return state

    def _finish(self, notebook_dir: Path, state: dict[str, Any], op_id: str, status: str = "done") -> None:
        state["operations"][op_id] = {
            "status": status,
            "finished_at": _utc_now(),
        }
        self._write_state(notebook_dir, state)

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
