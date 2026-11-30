#!/usr/bin/env python3
"""Contract check for the air-gapped deployment profile (Fase 107)."""

from __future__ import annotations

import argparse
import re
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PROFILE = ROOT / "config" / "airgapped.toml"
CLOUD_PROVIDERS = {"anthropic", "openai_compatible", "opencode"}


def check(config_path: Path) -> list[str]:
    problems: list[str] = []
    data = tomllib.loads(config_path.read_text(encoding="utf-8"))
    if data.get("privacy", {}).get("mode") != "airgapped":
        problems.append(f"{config_path}: privacy.mode must be 'airgapped'")

    provider = data.get("agent", {}).get("llm", {}).get("provider")
    if provider in CLOUD_PROVIDERS:
        problems.append(f"{config_path}: cloud provider {provider!r} is not allowed")
    if provider not in {"local", "ollama"}:
        problems.append(f"{config_path}: provider must be 'local' or 'ollama', got {provider!r}")

    if data.get("webclip", {}).get("enabled") is not False:
        problems.append(f"{config_path}: webclip must be disabled")
    if data.get("retrieval", {}).get("embeddings", {}).get("enabled") is not False:
        problems.append(f"{config_path}: remote embeddings must be disabled")

    template = ROOT / "templates" / "reveal" / "index.html"
    html = template.read_text(encoding="utf-8")
    if re.search(r"https?://(?:cdn\.|unpkg\.|jsdelivr)", html):
        problems.append(f"{template}: external CDN references are not allowed")
    for asset in ("vendor/reveal/reveal.css", "vendor/reveal/reveal.js"):
        if not (ROOT / asset).exists():
            problems.append(f"{asset}: local reveal asset is missing")

    required = [
        "src/shared/privacy/mode.ts",
        "src/backend/server/privacy/policy.ts",
        "src/backend/server/privacy/turnGuard.ts",
        "src/backend/server/process/sandbox.ts",
        "src/shared/llm/ggufValidator.ts",
        "docs/architettura/THREAT_MODEL.md",
    ]
    for rel in required:
        if not (ROOT / rel).exists():
            problems.append(f"{rel}: required air-gapped control is missing")
    return problems


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config", type=Path, default=PROFILE)
    args = parser.parse_args()
    problems = check(args.config)
    if problems:
        for problem in problems:
            print(f"ERROR {problem}")
        return 1
    print(f"air-gapped contract OK ({args.config.relative_to(ROOT)})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
