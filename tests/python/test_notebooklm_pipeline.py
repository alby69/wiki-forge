"""Phase 114 — Gemini Notebook pipeline contract tests (no network, no secrets).

The tests exercise the same ``NotebookLmPipeline`` contract the real adapter
maps onto ``notebooklm-py``. They prove the safety invariants of the mutation
side: draft-only output, secret redaction, SSRF rejection, source caps,
non-idempotent replay blocking, artifact mapping and a reimport plan that can
never promote a note to ``stable``.
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import subprocess
import sys
from pathlib import Path
from typing import Any, Mapping, Sequence

import pytest

from src.backend.wikiforge.core.script_schema import SCRIPT_AUTOMATION, SCRIPT_SCHEMAS
from src.backend.wikiforge.integrations.notebooklm.adapter import (
    NotebookLmBridge,
    NotebookLmError,
    NotebookLmFeatureUnavailable,
    NotebookLmPipelineBridge,
    NotebookLmReplayBlocked,
    NotebookLmSettings,
    open_pipeline,
)

REPO_ROOT = Path(__file__).resolve().parents[2]


class FakePipeline:
    """Deterministic stand-in for ``notebooklm-py``; never touches the network."""

    def __init__(self) -> None:
        self.notebooks: list[dict[str, Any]] = []
        self.created = 0
        self.added: list[tuple[str, str, str]] = []
        self.artifacts: list[tuple[str, str, str | None]] = []
        self.download_kinds: list[str] = []

    async def create_notebook(self, title: str) -> Mapping[str, Any]:
        self.created += 1
        return {"id": "nb-new", "title": title}

    async def list_notebooks(self) -> Sequence[Mapping[str, Any]]:
        return list(self.notebooks)

    async def add_url_source(self, notebook_id: str, url: str) -> Mapping[str, Any]:
        self.added.append((notebook_id, "url", url))
        return {"id": "src-url", "status": "ready"}

    async def add_text_source(self, notebook_id: str, title: str, text: str) -> Mapping[str, Any]:
        self.added.append((notebook_id, title, text))
        return {"id": "src-text", "status": "ready"}

    async def add_file_source(self, notebook_id: str, file_path: str) -> Mapping[str, Any]:
        self.added.append((notebook_id, "file", file_path))
        return {"id": "src-file", "status": "ready"}

    async def wait_until_ready(
        self, notebook_id: str, source_id: str, *, timeout: float | None = None
    ) -> Mapping[str, Any]:
        return {"id": source_id, "status": "ready"}

    async def add_research(
        self, notebook_id: str, query: str, *, depth: str = "fast", auto_import: bool = True
    ) -> Mapping[str, Any]:
        return {"id": "res-1", "status": "preparing", "depth": depth, "auto_import": auto_import}

    async def wait_for_research(
        self, notebook_id: str, research_id: str, *, timeout: float | None = None
    ) -> Mapping[str, Any]:
        return {"id": research_id, "status": "completed"}

    async def ask(
        self, notebook_id: str, question: str, *, persona: str | None = None
    ) -> Mapping[str, Any]:
        return {
            "answer": "The paper claims X.",
            "citations": [{"source_id": "src-1", "quote": "Line A"}],
        }

    async def create_note(self, notebook_id: str, title: str, content: str) -> Mapping[str, Any]:
        return {"id": "note-1", "title": title}

    async def generate_artifact(
        self, notebook_id: str, kind: str, *, instructions: str | None = None
    ) -> Mapping[str, Any]:
        self.artifacts.append((notebook_id, kind, instructions))
        return {"id": "art-1", "status": "pending"}

    async def wait_for_artifact(
        self, notebook_id: str, artifact_id: str, *, timeout: float | None = None
    ) -> Mapping[str, Any]:
        return {"id": artifact_id, "status": "completed"}

    async def download_artifact(
        self, notebook_id: str, artifact_id: str, kind: str, destination: Path
    ) -> bytes:
        self.download_kinds.append(kind)
        if kind == "mind_map":
            return json.dumps(
                {"nodes": [{"title": "Topic A"}, {"title": "Topic B"}]},
                ensure_ascii=False,
            ).encode("utf-8")
        if kind == "audio":
            return b"ID3fake-mp3"
        return f"artifact body for {kind}\n".encode("utf-8")


def _bridge(tmp_path: Path, *, max_sources: int = 50) -> tuple[NotebookLmPipelineBridge, FakePipeline]:
    pipeline = FakePipeline()
    return NotebookLmPipelineBridge(pipeline, tmp_path, max_sources=max_sources), pipeline


def _manifest(path: Path, notebook_id: str = "nb-1") -> dict[str, Any]:
    return json.loads((path / notebook_id / "manifest.json").read_text(encoding="utf-8"))


def test_create_notebook_is_draft_and_idempotent(tmp_path: Path) -> None:
    bridge, pipeline = _bridge(tmp_path)

    first = asyncio.run(bridge.create_notebook("AI Research"))
    assert first["notebook_id"] == "nb-new"
    assert first["status"] == "draft"
    assert first["trust"] == "untrusted"
    assert pipeline.created == 1

    pipeline.notebooks = [{"id": "nb-new", "title": "AI Research"}]
    second = asyncio.run(bridge.create_notebook("AI Research"))
    assert second["reused"] is True
    assert pipeline.created == 1, "an existing title must be reused via get/list"

    manifest = json.loads((tmp_path / "nb-new" / "manifest.json").read_text(encoding="utf-8"))
    assert manifest["status"] == "draft"
    assert manifest["trust"] == "untrusted"
    assert manifest["auto_stable"] is False
    assert not (tmp_path / "wiki").exists()


def test_add_text_source_redacts_secrets_before_upload_and_storage(tmp_path: Path) -> None:
    bridge, pipeline = _bridge(tmp_path)

    result = asyncio.run(
        bridge.add_source(
            "nb-1",
            "text",
            "api_key=supersecretvalue and normal notes",
            title="Notes",
        )
    )

    assert result["source_id"] == "src-text"
    _, _, uploaded = pipeline.added[0]
    assert "supersecretvalue" not in uploaded
    assert "[REDACTED:secret]" in uploaded

    raw_manifest = (tmp_path / "nb-1" / "manifest.json").read_text(encoding="utf-8")
    assert "supersecretvalue" not in raw_manifest
    manifest = json.loads(raw_manifest)
    assert manifest["sources"][0]["trust"] == "untrusted"
    assert manifest["unresolved_citations"][0]["reason"] == "citation-not-verifiable"


def test_url_source_rejects_private_hosts(tmp_path: Path) -> None:
    bridge, pipeline = _bridge(tmp_path)

    with pytest.raises(NotebookLmError) as exc:
        asyncio.run(bridge.add_source("nb-1", "url", "http://127.0.0.1/private"))
    assert "rejected" in str(exc.value)
    assert pipeline.added == []


def test_source_cap_is_enforced(tmp_path: Path) -> None:
    bridge, _ = _bridge(tmp_path, max_sources=1)

    asyncio.run(bridge.add_source("nb-1", "text", "first"))
    with pytest.raises(NotebookLmError) as exc:
        asyncio.run(bridge.add_source("nb-1", "text", "second"))
    assert "source cap" in str(exc.value)


def test_non_idempotent_research_replay_is_blocked(tmp_path: Path) -> None:
    bridge, _ = _bridge(tmp_path)
    notebook_dir = tmp_path / "nb-1"
    notebook_dir.mkdir(parents=True)
    op_id = "research:fast:" + hashlib.sha256(b"what changed?").hexdigest()[:16]
    (notebook_dir / "_notebooklm_state.json").write_text(
        json.dumps({"operations": {op_id: {"status": "unknown"}}}),
        encoding="utf-8",
    )

    with pytest.raises(NotebookLmReplayBlocked):
        asyncio.run(bridge.research("nb-1", "what changed?"))


def test_research_writes_draft_note(tmp_path: Path) -> None:
    bridge, _ = _bridge(tmp_path)

    result = asyncio.run(bridge.research("nb-1", "quantum error correction", depth="deep"))
    assert result["status"] == "completed"

    note = Path(result["note"]).read_text(encoding="utf-8")
    assert "status: draft" in note
    assert "trust: untrusted" in note
    assert "status: stable" not in note
    assert "quantum error correction" in note


def test_ask_writes_draft_with_unresolved_citations(tmp_path: Path) -> None:
    bridge, _ = _bridge(tmp_path)

    result = asyncio.run(bridge.ask("nb-1", "What are the main findings?"))
    note = Path(result["file"]).read_text(encoding="utf-8")
    assert result["citations"] == 1
    assert "status: draft" in note
    assert "trust: untrusted" in note
    assert "unresolved" in note
    assert "status: stable" not in note

    manifest = _manifest(tmp_path)
    assert manifest["chat"][0]["citations"][0]["verifiable"] is False
    assert manifest["unresolved_citations"][-1]["reason"] == "citation-not-verifiable"
    assert not (tmp_path / "wiki").exists()


def test_mind_map_artifact_downloads_json_and_writes_wikilinks(tmp_path: Path) -> None:
    bridge, pipeline = _bridge(tmp_path)

    result = asyncio.run(
        bridge.generate_artifact("nb-1", "mind_map", instructions="map the paper")
    )

    downloaded = Path(result["file"])
    assert downloaded.exists()
    assert downloaded.suffix == ".json"
    assert pipeline.download_kinds == ["mind_map"]

    note = Path(result["note"]).read_text(encoding="utf-8")
    assert "[[Topic A]]" in note
    assert "[[Topic B]]" in note
    assert "status: draft" in note

    meta = json.loads(Path(result["meta"]).read_text(encoding="utf-8"))
    assert meta["trust"] == "untrusted"
    assert meta["auto_stable"] is False
    assert meta["artifact_id"] == "art-1"


def test_binary_artifact_is_materialized_without_wiki_write(tmp_path: Path) -> None:
    bridge, _ = _bridge(tmp_path)

    result = asyncio.run(bridge.generate_artifact("nb-1", "audio"))
    downloaded = Path(result["file"])
    assert downloaded.read_bytes() == b"ID3fake-mp3"
    assert downloaded.suffix == ".mp3"
    assert not (tmp_path / "wiki").exists()


def test_unknown_artifact_kind_is_rejected(tmp_path: Path) -> None:
    bridge, pipeline = _bridge(tmp_path)

    with pytest.raises(NotebookLmError):
        asyncio.run(bridge.generate_artifact("nb-1", "podcast"))
    assert pipeline.artifacts == []


def test_reimport_plan_is_draft_only_and_blocks_stable(tmp_path: Path) -> None:
    bridge, _ = _bridge(tmp_path)
    asyncio.run(bridge.add_source("nb-1", "text", "hello world"))
    asyncio.run(bridge.ask("nb-1", "Why?"))

    plan = asyncio.run(bridge.reimport_plan("nb-1"))

    assert plan["status"] == "draft"
    assert plan["trust"] == "untrusted"
    assert plan["auto_stable"] is False
    assert plan["stable_allowed"] is False
    assert plan["problems"] == []
    assert plan["steps"][-1] == {
        "id": "set_stable",
        "command": "manual review only",
        "status": "blocked",
        "writes": "wiki/",
    }
    assert (tmp_path / "nb-1" / "reimport.json").exists()
    assert not (tmp_path / "wiki").exists()


def test_missing_capability_fails_closed(tmp_path: Path) -> None:
    class ReadOnlyPipeline:
        async def list_notebooks(self) -> Sequence[Mapping[str, Any]]:
            return []

    bridge = NotebookLmPipelineBridge(ReadOnlyPipeline(), tmp_path)  # type: ignore[arg-type]
    with pytest.raises(NotebookLmFeatureUnavailable):
        asyncio.run(bridge.create_notebook("No create method"))


def test_open_pipeline_is_disabled_by_default(tmp_path: Path) -> None:
    settings = NotebookLmSettings(enabled=False, export_root=tmp_path, has_auth_json=False)
    with pytest.raises(NotebookLmError) as exc:
        open_pipeline(export_root=tmp_path, settings=settings)
    assert exc.value.code == "disabled"


def test_legacy_read_bridge_still_works(tmp_path: Path) -> None:
    class Reader:
        async def get_notebook(self, notebook_id: str) -> Mapping[str, Any]:
            return {"id": notebook_id, "title": "Legacy"}

        async def list_sources(self, notebook_id: str) -> Sequence[Mapping[str, Any]]:
            return []

        async def get_source_text(self, notebook_id: str, source_id: str) -> str:
            return ""

    manifest = asyncio.run(NotebookLmBridge(Reader(), tmp_path).export_notebook("nb-legacy"))
    assert manifest["status"] == "draft"
    assert (tmp_path / "nb-legacy" / "manifest.json").exists()


def test_pipeline_script_is_registered_but_not_schedulable() -> None:
    assert "notebooklm_pipeline" in SCRIPT_SCHEMAS
    automation = SCRIPT_AUTOMATION["notebooklm_pipeline"]
    assert automation["safety"] == "workspace"
    assert automation["schedulable"] is False
    assert automation["enabledDefault"] is False
    assert "network" in automation["requires"]

    params = {param["name"] for param in SCRIPT_SCHEMAS["notebooklm_pipeline"]["parameters"]}
    assert set(automation["defaultArgs"]).issubset(params)
    assert {"action", "notebook_id", "kind", "query", "question"}.issubset(params)


def test_cli_status_is_offline_and_machine_readable() -> None:
    proc = subprocess.run(
        [sys.executable, "scripts/notebooklm_pipeline.py", "--action", "status", "--json"],
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, proc.stderr
    payload = json.loads(proc.stdout)
    assert payload["status"] == "ok"
    assert payload["stable_allowed"] is False
    assert payload["writes"] == "raw/notebooklm/"


def test_cli_preflight_is_offline_and_reports_live_smoke_plan() -> None:
    proc = subprocess.run(
        [sys.executable, "scripts/notebooklm_pipeline.py", "--action", "preflight", "--json"],
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, proc.stderr
    payload = json.loads(proc.stdout)
    assert payload["status"] == "ok"
    assert payload["ready_for_live_smoke"] is False
    assert payload["stable_allowed"] is False
    assert payload["manual_smoke"]["required"] is True
    assert "never run in ci" in payload["manual_smoke"]["reason"].lower()
    ids = {check["id"] for check in payload["checks"]}
    assert {"package-installed", "feature-enabled", "auth-configured", "draft-only-contract", "ci-gate-isolated"}.issubset(ids)
    commands = "\n".join(payload["manual_smoke"]["commands"])
    assert "--action create" in commands
    assert "--action reimport" in commands


def test_cli_json_schema_matches_the_ssot() -> None:
    proc = subprocess.run(
        [sys.executable, "scripts/notebooklm_pipeline.py", "--json-schema"],
        cwd=str(REPO_ROOT),
        capture_output=True,
        text=True,
        check=False,
    )
    assert proc.returncode == 0, proc.stderr
    assert json.loads(proc.stdout) == SCRIPT_SCHEMAS["notebooklm_pipeline"]
