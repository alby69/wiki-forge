"""Phase 114 — optional Gemini Notebook integration contract tests.

These tests never import ``notebooklm-py`` and never touch the network. They
exercise the same reader contract the real adapter maps onto, plus the safety
guarantees required by the roadmap: draft-only output, secret redaction,
non-idempotent replay blocking, and URL/SSRF validation.
"""

from __future__ import annotations

import asyncio
import json
from pathlib import Path
from typing import Any, Mapping, Sequence

import pytest

from src.backend.wikiforge.core.script_schema import SCRIPT_AUTOMATION, SCRIPT_SCHEMAS
from src.backend.wikiforge.integrations.notebooklm.adapter import (
    NotebookLmBridge,
    NotebookLmError,
    NotebookLmReplayBlocked,
    NotebookLmSettings,
    export_notebook,
)


class FakeReader:
    def __init__(self) -> None:
        self.added_urls: list[tuple[str, str]] = []

    async def get_notebook(self, notebook_id: str) -> Mapping[str, Any]:
        return {"id": notebook_id, "title": "AI Research Notebook"}

    async def list_sources(self, notebook_id: str) -> Sequence[Mapping[str, Any]]:
        return [
            {"id": "src-1", "title": "Paper One", "url": "https://example.com/paper"},
            {"id": "src-2", "title": "Interview Notes", "type": "text"},
        ]

    async def get_source_text(self, notebook_id: str, source_id: str) -> str:
        if source_id == "src-1":
            return "Line A\nLine B with api_key=sk-abcdefghijklmnopqrstuvwx\n"
        return "Intervista: contenuto non fidato.\n"

    async def add_url(self, notebook_id: str, url: str) -> None:
        self.added_urls.append((notebook_id, url))


def _settings(root: Path) -> NotebookLmSettings:
    return NotebookLmSettings(
        enabled=True,
        export_root=root,
        has_auth_json=True,
        profile="test",
    )


def test_export_is_draft_only_and_never_writes_to_wiki(tmp_path: Path) -> None:
    manifest = asyncio.run(
        export_notebook(
            "nb-123",
            export_root=tmp_path,
            reader=FakeReader(),
            settings=_settings(tmp_path),
        )
    )

    assert manifest["status"] == "draft"
    assert manifest["trust"] == "untrusted"
    assert manifest["auto_stable"] is False
    assert len(manifest["sources"]) == 2
    assert not (tmp_path / "wiki").exists()

    output = tmp_path / "nb-123"
    source_files = sorted(p for p in output.glob("*.md") if p.name != "README.md")
    assert len(source_files) == 2
    for path in source_files:
        text = path.read_text(encoding="utf-8")
        assert "status: draft" in text
        assert "trust: untrusted" in text
        assert "status: stable" not in text
        assert f"notebook_id: \"nb-123\"" in text


def test_export_redacts_secrets_and_preserves_provenance(tmp_path: Path) -> None:
    asyncio.run(
        export_notebook(
            "nb-123",
            export_root=tmp_path,
            reader=FakeReader(),
            settings=_settings(tmp_path),
        )
    )

    combined = "\n".join(
        p.read_text(encoding="utf-8") for p in (tmp_path / "nb-123").glob("*.md")
    )
    assert "sk-abcdefghijklmnopqrstuvwx" not in combined
    assert "[REDACTED:" in combined

    manifest = json.loads((tmp_path / "nb-123" / "manifest.json").read_text(encoding="utf-8"))
    assert manifest["unresolved_citations"][0]["reason"] == "citation-not-verifiable"
    assert all(source["citation_anchor"] is None for source in manifest["sources"])


def test_disabled_feature_fails_closed(tmp_path: Path) -> None:
    settings = NotebookLmSettings(enabled=False, export_root=tmp_path, has_auth_json=False)
    with pytest.raises(NotebookLmError) as exc:
        asyncio.run(
            export_notebook(
                "nb-123",
                export_root=tmp_path,
                reader=FakeReader(),
                settings=settings,
            )
        )
    assert exc.value.code == "disabled"


def test_non_idempotent_replay_is_blocked(tmp_path: Path) -> None:
    notebook_dir = tmp_path / "nb-123"
    notebook_dir.mkdir(parents=True)
    op_id = "export:nb-123"
    (notebook_dir / "_notebooklm_state.json").write_text(
        json.dumps({"operations": {op_id: {"status": "unknown"}}}),
        encoding="utf-8",
    )

    with pytest.raises(NotebookLmReplayBlocked):
        asyncio.run(
            export_notebook(
                "nb-123",
                export_root=tmp_path,
                reader=FakeReader(),
                settings=_settings(tmp_path),
            )
        )


def test_url_sources_are_ssrf_checked(tmp_path: Path) -> None:
    bridge = NotebookLmBridge(FakeReader(), tmp_path)
    with pytest.raises(NotebookLmError) as exc:
        asyncio.run(bridge.add_url_source("nb-123", "http://127.0.0.1/private"))
    assert "rejected" in str(exc.value)

    # A reader that does not expose sources.add_url is reported, not silently ignored.
    with pytest.raises(NotebookLmError) as exc2:
        asyncio.run(bridge.add_url_source("nb-123", "https://example.com/ok"))
    assert exc2.value.code == "not-installed"


def test_script_is_registered_but_not_schedulable() -> None:
    assert "notebooklm_sync" in SCRIPT_SCHEMAS
    automation = SCRIPT_AUTOMATION["notebooklm_sync"]
    assert automation["safety"] == "workspace"
    assert automation["schedulable"] is False
    assert automation["enabledDefault"] is False
    assert "network" in automation["requires"]

    params = {param["name"] for param in SCRIPT_SCHEMAS["notebooklm_sync"]["parameters"]}
    assert set(automation["defaultArgs"]).issubset(params)
