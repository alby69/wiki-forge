import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def test_import_bibtex(tmp_path: Path) -> None:
    bib = tmp_path / "refs.bib"
    bib.write_text("@article{doe2024, title={A Paper}, author={Doe, John}, year={2024}}\n", encoding="utf-8")
    rel_out = "wiki/_test_bibliography.md"
    out = ROOT / rel_out
    if out.exists():
        out.unlink()
    result = subprocess.run(
        [sys.executable, str(ROOT / "scripts" / "import_bibliography.py"), str(bib), "--output", rel_out],
        cwd=ROOT, capture_output=True, text=True, check=False,
    )
    assert result.returncode == 0, result.stderr
    assert out.exists()
    text = out.read_text()
    assert "[@doe2024]" in text
    out.unlink()
