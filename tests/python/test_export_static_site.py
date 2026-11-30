import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def test_export_static_site_only_stable(tmp_path: Path) -> None:
    wiki = tmp_path / "wiki"
    wiki.mkdir()
    (wiki / "stable.md").write_text("---\ntitle: S\nstatus: stable\n---\n\n# S\n", encoding="utf-8")
    (wiki / "draft.md").write_text("---\ntitle: D\nstatus: draft\n---\n\n# D\n", encoding="utf-8")
    raw = wiki / "raw"
    raw.mkdir()
    (raw / "x.md").write_text("---\nstatus: stable\n---\n", encoding="utf-8")

    out = tmp_path / "site"
    result = subprocess.run(
        [sys.executable, str(ROOT / "scripts" / "export_static_site.py"), "--wiki", str(wiki), "--output", str(out)],
        cwd=ROOT, capture_output=True, text=True, check=False,
    )
    assert result.returncode == 0, result.stderr
    assert (out / "stable.md").exists()
    assert not (out / "draft.md").exists()
    assert not (out / "raw").exists()
    index = json.loads((out / "index.json").read_text())
    assert index["count"] == 1
