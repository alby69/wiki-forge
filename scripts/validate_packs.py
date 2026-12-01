#!/usr/bin/env python3
"""Validate every installable pack on an empty temporary vault."""

import argparse
import json
import subprocess
import sys
import tempfile
import shutil
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
PYTHON = sys.executable


def _run(cmd: list[str]) -> subprocess.CompletedProcess:
    return subprocess.run(cmd, cwd=str(REPO_ROOT), capture_output=True, text=True, check=False)


def _maturity_ok(payload: dict) -> bool:
    stage = str(payload.get("overall_stage", ""))
    level = payload.get("average_level", 0)
    try:
        level = float(level)
    except (TypeError, ValueError):
        level = 0.0
    return stage.startswith(("L2", "L3", "L4")) or level >= 1.8


def validate_pack(name: str) -> dict:
    vault = Path(tempfile.mkdtemp(prefix=f"wf-pack-{name}-"))
    result = {
        "pack": name,
        "install": False,
        "okf_lint": False,
        "shacl": False,
        "maturity": False,
        "maturity_stage": None,
        "errors": [],
    }
    try:
        # Install via real pack_manager CLI.
        proc = _run([PYTHON, str(REPO_ROOT / "scripts" / "pack_manager.py"), "install", name, "--target", str(vault)])
        if proc.returncode != 0:
            result["errors"].append(f"install failed: {proc.stderr.strip() or proc.stdout.strip()}")
            return result
        result["install"] = True

        # OKF lint via real CLI.
        proc = _run([PYTHON, str(REPO_ROOT / "scripts" / "okf_lint.py"), str(vault), "--json"])
        try:
            okf_payload = json.loads(proc.stdout)
        except Exception:
            okf_payload = {}
        if proc.returncode == 0 and okf_payload.get("status") == "success" and okf_payload.get("errors_count", 1) == 0:
            result["okf_lint"] = True
        else:
            result["errors"].append(f"okf_lint failed: {proc.stderr.strip() or proc.stdout.strip()}")

        # SHACL validation via real CLI.
        proc = _run([PYTHON, "-m", "src.backend.wikiforge.semantics.shacl_validator", "--wiki-dir", str(vault)])
        try:
            shacl_payload = json.loads(proc.stdout)
        except Exception:
            shacl_payload = {}
        if proc.returncode == 0 and shacl_payload.get("conforms") is True:
            result["shacl"] = True
        else:
            result["errors"].append(f"shacl failed: {proc.stderr.strip() or proc.stdout.strip()}")

        # KE maturity via real CLI.
        proc = _run([PYTHON, str(REPO_ROOT / "scripts" / "ke_maturity.py"), "--wiki-dir", str(vault), "--json"])
        try:
            maturity_payload = json.loads(proc.stdout)
        except Exception:
            maturity_payload = {}
        stage = maturity_payload.get("overall_stage")
        result["maturity_stage"] = stage
        if proc.returncode == 0 and _maturity_ok(maturity_payload):
            result["maturity"] = True
        else:
            result["errors"].append(f"maturity failed: {proc.stderr.strip() or proc.stdout.strip()}")

        result["passed"] = all((result["install"], result["okf_lint"], result["shacl"], result["maturity"]))
    finally:
        shutil.rmtree(vault, ignore_errors=True)
    return result


def main():
    parser = argparse.ArgumentParser(description="Validate installable packs")
    parser.add_argument("--pack", help="Validate a single pack")
    parser.add_argument("--json", action="store_true", help="Output JSON")
    args = parser.parse_args()

    # Discover packs.
    if args.pack:
        names = [args.pack]
    else:
        import importlib.util
        spec = importlib.util.spec_from_file_location('pack_manager', str(REPO_ROOT / 'scripts' / 'pack_manager.py'))
        pm = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(pm)
        list_packs = pm.list_packs
        names = [p["name"] if isinstance(p, dict) else p for p in list_packs()]

    results = [validate_pack(n) for n in names]
    all_passed = all(r.get("passed") for r in results)

    payload = {
        "status": "success" if all_passed else "error",
        "passed": all_passed,
        "packs": results,
    }

    if args.json:
        print(json.dumps(payload, indent=2))
    else:
        for r in results:
            status = "PASS" if r.get("passed") else "FAIL"
            print(f"{r['pack']}: {status} (maturity={r['maturity_stage']})")
            for err in r["errors"]:
                print(f"  - {err}")

    sys.exit(0 if all_passed else 1)


if __name__ == "__main__":
    main()
