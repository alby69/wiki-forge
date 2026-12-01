import importlib.util
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SPEC = importlib.util.spec_from_file_location("validate_packs", ROOT / "scripts" / "validate_packs.py")
vp = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(vp)


def test_validate_all_packs_pass():
    # Invoke as CLI to exercise real commands.
    proc = subprocess.run(
        [sys.executable, str(ROOT / "scripts" / "validate_packs.py"), "--json"],
        cwd=ROOT, capture_output=True, text=True, check=False,
    )
    assert proc.returncode == 0, proc.stderr
    data = json.loads(proc.stdout)
    assert data["passed"] is True
    assert len(data["packs"]) == 6
    for p in data["packs"]:
        assert p["passed"] is True, p


def test_validate_single_pack():
    proc = subprocess.run(
        [sys.executable, str(ROOT / "scripts" / "validate_packs.py"), "--pack", "compliance-iso", "--json"],
        cwd=ROOT, capture_output=True, text=True, check=False,
    )
    assert proc.returncode == 0, proc.stderr
    data = json.loads(proc.stdout)
    assert data["packs"][0]["pack"] == "compliance-iso"
    assert data["packs"][0]["passed"] is True
