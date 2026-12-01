import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from src.backend.wikiforge.security.content_security import validate_url


def test_blocks_metadata_ip():
    ok, reason = validate_url("http://169.254.169.254/latest/meta-data/")
    assert ok is False
    assert "metadata" in reason or "private" in reason or "link-local" in reason


def test_blocks_localhost():
    ok, _ = validate_url("http://localhost:8080/x")
    assert ok is False


def test_blocks_private_ip():
    ok, _ = validate_url("http://10.0.0.1/x")
    assert ok is False


def test_allows_public_host():
    ok, _ = validate_url("https://example.com/x")
    assert ok is True
