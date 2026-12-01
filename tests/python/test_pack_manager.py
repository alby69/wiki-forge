import importlib.util
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SPEC = importlib.util.spec_from_file_location("pack_manager", ROOT / "scripts" / "pack_manager.py")
pm = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(pm)


def test_list_packs_returns_six():
    packs = pm.list_packs()
    names = [p["name"] if isinstance(p, dict) else p for p in packs]
    expected = {
        "compliance-iso",
        "gdpr-registro-trattamenti",
        "onboarding-aziendale",
        "quaderno-di-laboratorio",
        "legale-pratica",
        "corso-didattico",
    }
    assert set(names) == expected
    assert len(names) == 6


def test_install_prints_warning_and_creates_files(tmp_path, capsys):
    target = tmp_path / "vault"
    result = pm.install_pack("compliance-iso", target)
    captured = capsys.readouterr()
    assert "WARNING" in captured.err or "WARNING" in captured.out
    assert (target / "index.md").exists()
    assert (target / "contesto-organizzativo.md").exists()
    assert result["warning"]


def test_remove_is_pack_scoped(tmp_path):
    target = tmp_path / "vault"
    # Pre-existing user file
    target.mkdir()
    (target / "user-note.md").write_text("user", encoding="utf-8")
    pm.install_pack("compliance-iso", target)
    pm.remove_pack("compliance-iso", target)
    assert (target / "user-note.md").exists()
    assert not (target / "contesto-organizzativo.md").exists()


def test_reject_unknown_pack(tmp_path):
    try:
        pm.install_pack("does-not-exist", tmp_path / "vault")
    except Exception as exc:
        assert isinstance(exc, (ValueError, FileNotFoundError))
    else:
        raise AssertionError("expected exception")


def test_reject_path_traversal(tmp_path):
    for bad in ("../evil", "a/b", ".."):
        try:
            pm.install_pack(bad, tmp_path / "vault")
        except Exception as exc:
            assert isinstance(exc, (ValueError, FileNotFoundError))
        else:
            raise AssertionError(f"expected exception for {bad}")


def test_cli_list_json():
    proc = subprocess.run(
        [sys.executable, str(ROOT / "scripts" / "pack_manager.py"), "list"],
        cwd=ROOT, capture_output=True, text=True, check=False,
    )
    assert proc.returncode == 0
    data = json.loads(proc.stdout)
    assert len(data["packs"]) == 6
