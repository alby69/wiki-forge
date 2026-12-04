#!/usr/bin/env python3
"""Optional Gemini Notebook (NotebookLM) bridge for wiki-forge (Phase 114).

The script exports a notebook read-only into ``raw/notebooklm/<id>/`` using the
unofficial ``notebooklm-py`` package. It is disabled by default and never
writes to ``wiki/``: outputs stay ``status: draft`` and ``trust: untrusted``.

Examples:
    python scripts/notebooklm_sync.py --status --json
    WIKIFORGE_NOTEBOOKLM_ENABLED=1 NOTEBOOKLM_HOME=~/.notebooklm \\
        python scripts/notebooklm_sync.py --notebook-id <id> --json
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
    NotebookLmError,
    NotebookLmSettings,
    export_notebook,
)


def _status(settings: NotebookLmSettings) -> dict:
    return {
        "enabled": settings.enabled,
        "installed": importlib.util.find_spec("notebooklm") is not None,
        "auth_configured": settings.has_auth_json,
        "profile": settings.profile,
        "export_root": str(settings.export_root),
        "schedulable": False,
        "writes": "raw/notebooklm/",
        "stable_allowed": False,
    }


def _emit(payload: dict, as_json: bool) -> None:
    if as_json:
        print(json.dumps(payload, indent=2, sort_keys=True))
        return
    for key, value in payload.items():
        print(f"{key}: {value}")


def main(argv: list[str] | None = None) -> int:
    check_and_handle_json_schema("notebooklm_sync")
    parser = argparse.ArgumentParser(description="Export a Gemini Notebook into raw/notebooklm/.")
    parser.add_argument("--notebook-id", help="Notebook id to export.")
    parser.add_argument("--output-dir", type=Path, default=Path("raw/notebooklm"), help="Export root (default: raw/notebooklm).")
    parser.add_argument("--status", action="store_true", help="Print the integration status without network calls.")
    parser.add_argument("--force", action="store_true", help="Allow replay after a manual reconciliation of an UNKNOWN operation.")
    parser.add_argument("--json", action="store_true", help="Emit machine-readable JSON on stdout.")
    args = parser.parse_args(argv)

    try:
        config = get_project_config(REPO_ROOT)
    except Exception:
        config = {}
    settings = NotebookLmSettings.from_config(config, args.output_dir)

    if args.status:
        _emit({"status": "ok", **_status(settings)}, args.json)
        return 0

    if not args.notebook_id:
        parser.error("--notebook-id is required unless --status is used")

    try:
        manifest = asyncio.run(
            export_notebook(
                args.notebook_id,
                export_root=args.output_dir,
                force=args.force,
                settings=settings,
            )
        )
    except NotebookLmError as exc:
        _emit({"status": "error", "code": exc.code, "message": exc.message}, args.json)
        return 2

    _emit(
        {
            "status": "success",
            "notebook_id": manifest["notebook_id"],
            "output_dir": manifest["output_dir"],
            "sources": len(manifest["sources"]),
            "note_status": manifest["status"],
            "trust": manifest["trust"],
            "auto_stable": manifest["auto_stable"],
        },
        args.json,
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
