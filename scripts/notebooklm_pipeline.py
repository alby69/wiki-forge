#!/usr/bin/env python3
"""Gemini Notebook (NotebookLM) pipeline for wiki-forge (Phase 114).

This is the optional mutation side of the integration: it creates notebooks,
adds sources, runs research, asks questions, generates artifacts and prepares
a draft-only OKF reimport. It is disabled by default and requires the optional
``notebooklm-py`` extra plus Google credentials.

Safety invariants:

* every local output lands in ``raw/notebooklm/<notebook_id>/``;
* notes are always ``status: draft`` and ``trust: untrusted``;
* nothing writes to ``wiki/`` and nothing is auto-promoted to ``stable``;
* non-idempotent remote operations are journaled and replay is refused unless
  the caller reconciled manually and passes ``--force``.

Examples:
    python scripts/notebooklm_pipeline.py --action status --json
    python scripts/notebooklm_pipeline.py --action create --title "AI Research"
    python scripts/notebooklm_pipeline.py --action add-url --notebook-id nb-1 \\
        --url https://example.com/paper
    python scripts/notebooklm_pipeline.py --action ask --notebook-id nb-1 \\
        --question "What are the main findings?"
    python scripts/notebooklm_pipeline.py --action artifact --notebook-id nb-1 \\
        --kind mind_map
"""

from __future__ import annotations

import argparse
import asyncio
import importlib.util
import json
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from src.backend.wikiforge.core.config import get_project_config  # noqa: E402
from src.backend.wikiforge.core.script_schema import check_and_handle_json_schema  # noqa: E402
from src.backend.wikiforge.integrations.notebooklm import (  # noqa: E402
    ARTIFACT_METHODS,
    RESEARCH_DEPTHS,
    SOURCE_KINDS,
    NotebookLmError,
    NotebookLmPipelineBridge,
    NotebookLmSettings,
    export_notebook,
    open_pipeline,
)

ACTIONS = (
    "status",
    "preflight",
    "create",
    "list",
    "add-url",
    "add-text",
    "add-file",
    "wait-source",
    "research",
    "ask",
    "note",
    "artifact",
    "mind-map",
    "export",
    "reimport",
)


def _settings(args: argparse.Namespace) -> NotebookLmSettings:
    try:
        config = get_project_config(REPO_ROOT)
    except Exception:
        config = {}
    return NotebookLmSettings.from_config(config, args.output_dir)


def _status(settings: NotebookLmSettings) -> dict:
    return {
        "enabled": settings.enabled,
        "installed": importlib.util.find_spec("notebooklm") is not None,
        "auth_configured": settings.has_auth_json,
        "profile": settings.profile,
        "export_root": str(settings.export_root),
        "max_sources": settings.max_sources,
        "schedulable": False,
        "writes": "raw/notebooklm/",
        "stable_allowed": False,
        "actions": list(ACTIONS),
    }


def _preflight(settings: NotebookLmSettings) -> dict:
    status = _status(settings)
    checks = [
        {
            "id": "package-installed",
            "ok": bool(status["installed"]),
            "detail": "Optional dependency `notebooklm-py` importable." if status["installed"] else "Install: pip install -r requirements-notebooklm.txt",
        },
        {
            "id": "feature-enabled",
            "ok": bool(status["enabled"]),
            "detail": "Feature flag enabled." if status["enabled"] else "Set [integrations.notebooklm].enabled=true or WIKIFORGE_NOTEBOOKLM_ENABLED=1.",
        },
        {
            "id": "auth-configured",
            "ok": bool(status["auth_configured"]),
            "detail": "NOTEBOOKLM_HOME or NOTEBOOKLM_AUTH_JSON is configured." if status["auth_configured"] else "Configure NOTEBOOKLM_HOME/NOTEBOOKLM_AUTH_JSON outside the repo (never commit secrets).",
        },
        {
            "id": "draft-only-contract",
            "ok": True,
            "detail": "Outputs stay in raw/notebooklm/ as draft+untrusted; no wiki write, no auto-stable.",
        },
        {
            "id": "ci-gate-isolated",
            "ok": True,
            "detail": "Live smoke is manual-only and excluded from npm run verify / CI.",
        },
    ]
    ready = all(check["ok"] for check in checks)
    smoke_commands = [
        "python scripts/notebooklm_pipeline.py --action status --json",
        "python scripts/notebooklm_pipeline.py --action preflight --json",
        "python scripts/notebooklm_pipeline.py --action create --title 'Wiki-Forge smoke' --json",
        "python scripts/notebooklm_pipeline.py --action add-url --notebook-id <ID> --url https://example.com --json",
        "python scripts/notebooklm_pipeline.py --action wait-source --notebook-id <ID> --source-id <SOURCE_ID> --json",
        "python scripts/notebooklm_pipeline.py --action ask --notebook-id <ID> --question 'Summarize the sources' --json",
        "python scripts/notebooklm_pipeline.py --action artifact --notebook-id <ID> --kind report --json",
        "python scripts/notebooklm_pipeline.py --action export --notebook-id <ID> --json",
        "python scripts/notebooklm_pipeline.py --action reimport --notebook-id <ID> --json",
    ]
    return {
        "status": "ok",
        "ready_for_live_smoke": ready,
        "checks": checks,
        "manual_smoke": {
            "required": True,
            "reason": "Real Gemini Notebook smoke needs Google credentials and unofficial network APIs; never run in CI.",
            "commands": smoke_commands,
            "acceptance": [
                "auth configured and notebooklm auth check passes outside CI",
                "create/list/add/wait/ask/artifact/download complete on a disposable notebook",
                "exported files land only under raw/notebooklm/<id>/",
                "manifest/notes are status=draft trust=untrusted auto_stable=false",
                "reimport plan blocks set_stable and lists compile/lint/shacl/verify/reindex gates",
            ],
        },
        **status,
    }


def _emit(payload: dict, as_json: bool) -> None:
    if as_json:
        print(json.dumps(payload, indent=2, sort_keys=True, default=str))
        return
    for key, value in payload.items():
        print(f"{key}: {value}")


def _read_text(value: str | None, file_path: str | None, label: str) -> str:
    if file_path:
        return Path(file_path).expanduser().read_text(encoding="utf-8")
    if value:
        return value
    raise ValueError(f"{label} is required (use --{label} or --{label}-file)")


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Draft-only Gemini Notebook (NotebookLM) pipeline for wiki-forge."
    )
    parser.add_argument("--action", choices=ACTIONS, default="status", help="Operation to run (default: status).")
    parser.add_argument("--notebook-id", help="Remote notebook id.")
    parser.add_argument("--title", help="Notebook, source or note title.")
    parser.add_argument("--url", help="URL source to add.")
    parser.add_argument("--text", help="Text source or note content.")
    parser.add_argument("--text-file", help="Read text source content from a file.")
    parser.add_argument("--file", help="File source to upload.")
    parser.add_argument("--source-id", help="Source id for wait-source.")
    parser.add_argument("--query", help="Research query.")
    parser.add_argument("--question", help="Chat question.")
    parser.add_argument("--depth", choices=sorted(RESEARCH_DEPTHS), default="fast", help="Research depth.")
    parser.add_argument("--persona", help="Optional chat persona.")
    parser.add_argument("--content", help="Note content.")
    parser.add_argument("--content-file", help="Read note content from a file.")
    parser.add_argument("--kind", choices=sorted(ARTIFACT_METHODS), help="Artifact kind.")
    parser.add_argument("--instructions", help="Optional artifact instructions.")
    parser.add_argument("--no-wait", action="store_true", help="Do not wait for remote completion.")
    parser.add_argument("--no-auto-import", action="store_true", help="Do not auto-import research sources.")
    parser.add_argument("--timeout", type=float, default=None, help="Remote wait timeout in seconds.")
    parser.add_argument("--output-dir", type=Path, default=Path("raw/notebooklm"), help="Export root.")
    parser.add_argument("--force", action="store_true", help="Allow replay after manual reconciliation of an UNKNOWN operation.")
    parser.add_argument("--json", action="store_true", help="Emit machine-readable JSON.")
    return parser


def _run(args: argparse.Namespace, settings: NotebookLmSettings) -> dict:
    if args.action == "status":
        return {"status": "ok", **_status(settings)}
    if args.action == "preflight":
        return _preflight(settings)

    bridge: NotebookLmPipelineBridge | None = None

    def get_bridge() -> NotebookLmPipelineBridge:
        nonlocal bridge
        if bridge is None:
            bridge = open_pipeline(export_root=args.output_dir, settings=settings)
        return bridge

    if args.action == "export":
        if not args.notebook_id:
            raise ValueError("--notebook-id is required for export")
        manifest = asyncio.run(
            export_notebook(
                args.notebook_id,
                export_root=args.output_dir,
                force=args.force,
                settings=settings,
            )
        )
        return {
            "status": "success",
            "action": "export",
            "notebook_id": manifest["notebook_id"],
            "output_dir": manifest["output_dir"],
            "sources": len(manifest["sources"]),
            "note_status": manifest["status"],
            "trust": manifest["trust"],
            "auto_stable": manifest["auto_stable"],
        }

    if args.action == "create":
        if not args.title:
            raise ValueError("--title is required for create")
        result = asyncio.run(get_bridge().create_notebook(args.title, force=args.force))
        return {"status": "success", "action": "create", **result}

    if args.action == "list":
        notebooks = asyncio.run(get_bridge().list_notebooks())
        return {"status": "success", "action": "list", "notebooks": notebooks, "count": len(notebooks)}

    if args.action == "add-url":
        if not (args.notebook_id and args.url):
            raise ValueError("--notebook-id and --url are required for add-url")
        result = asyncio.run(
            get_bridge().add_source(
                args.notebook_id,
                "url",
                args.url,
                title=args.title,
                timeout=args.timeout,
                wait=not args.no_wait,
                force=args.force,
            )
        )
        return {"status": "success", "action": "add-url", **result}

    if args.action == "add-text":
        if not args.notebook_id:
            raise ValueError("--notebook-id is required for add-text")
        text = _read_text(args.text, args.text_file, "text")
        result = asyncio.run(
            get_bridge().add_source(
                args.notebook_id,
                "text",
                text,
                title=args.title,
                timeout=args.timeout,
                wait=not args.no_wait,
                force=args.force,
            )
        )
        return {"status": "success", "action": "add-text", **result}

    if args.action == "add-file":
        if not (args.notebook_id and args.file):
            raise ValueError("--notebook-id and --file are required for add-file")
        result = asyncio.run(
            get_bridge().add_source(
                args.notebook_id,
                "file",
                args.file,
                title=args.title,
                timeout=args.timeout,
                wait=not args.no_wait,
                force=args.force,
            )
        )
        return {"status": "success", "action": "add-file", **result}

    if args.action == "wait-source":
        if not (args.notebook_id and args.source_id):
            raise ValueError("--notebook-id and --source-id are required for wait-source")
        result = asyncio.run(
            get_bridge().wait_source_ready(args.notebook_id, args.source_id, timeout=args.timeout)
        )
        return {"status": "success", "action": "wait-source", **result}

    if args.action == "research":
        if not (args.notebook_id and args.query):
            raise ValueError("--notebook-id and --query are required for research")
        result = asyncio.run(
            get_bridge().research(
                args.notebook_id,
                args.query,
                depth=args.depth,
                auto_import=not args.no_auto_import,
                timeout=args.timeout,
                wait=not args.no_wait,
                force=args.force,
            )
        )
        return {"status": "success", "action": "research", **result}

    if args.action == "ask":
        if not (args.notebook_id and args.question):
            raise ValueError("--notebook-id and --question are required for ask")
        result = asyncio.run(
            get_bridge().ask(
                args.notebook_id,
                args.question,
                persona=args.persona,
                force=args.force,
            )
        )
        return {"status": "success", "action": "ask", **result}

    if args.action == "note":
        if not (args.notebook_id and args.title):
            raise ValueError("--notebook-id and --title are required for note")
        content = _read_text(args.content, args.content_file, "content")
        result = asyncio.run(
            get_bridge().create_note(
                args.notebook_id, args.title, content, force=args.force
            )
        )
        return {"status": "success", "action": "note", **result}

    if args.action == "artifact":
        if not (args.notebook_id and args.kind):
            raise ValueError("--notebook-id and --kind are required for artifact")
        result = asyncio.run(
            get_bridge().generate_artifact(
                args.notebook_id,
                args.kind,
                instructions=args.instructions,
                wait=not args.no_wait,
                timeout=args.timeout,
                force=args.force,
            )
        )
        return {"status": "success", "action": "artifact", **result}

    if args.action == "mind-map":
        if not args.notebook_id:
            raise ValueError("--notebook-id is required for mind-map")
        result = asyncio.run(
            get_bridge().generate_artifact(
                args.notebook_id,
                "mind_map",
                instructions=args.instructions,
                wait=not args.no_wait,
                timeout=args.timeout,
                force=args.force,
            )
        )
        return {"status": "success", "action": "mind-map", **result}

    if args.action == "reimport":
        if not args.notebook_id:
            raise ValueError("--notebook-id is required for reimport")
        plan = asyncio.run(get_bridge().reimport_plan(args.notebook_id))
        return {"status": "success", "action": "reimport", **plan}

    raise ValueError(f"unsupported action {args.action!r}")


def main(argv: list[str] | None = None) -> int:
    check_and_handle_json_schema("notebooklm_pipeline")
    parser = _build_parser()
    args = parser.parse_args(argv)
    settings = _settings(args)

    try:
        payload = _run(args, settings)
    except NotImplementedError as exc:
        _emit({"status": "error", "code": "unsupported", "message": str(exc)}, args.json)
        return 2
    except NotebookLmError as exc:
        _emit({"status": "error", "code": exc.code, "message": exc.message}, args.json)
        return 2
    except (OSError, ValueError) as exc:
        _emit({"status": "error", "code": "bad-input", "message": str(exc)}, args.json)
        return 2

    _emit(payload, args.json)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
