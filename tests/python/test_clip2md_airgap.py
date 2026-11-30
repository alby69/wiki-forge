"""Fase 107 — web clipping must refuse to open sockets in air-gapped mode."""

from __future__ import annotations

import pytest

import clip2md


def test_clip_url_refuses_network_in_airgapped_mode(monkeypatch):
    monkeypatch.setenv("WIKI_FORGE_PRIVACY_MODE", "airgapped")
    with pytest.raises(ValueError, match="airgapped mode"):
        clip2md.clip_url("https://example.org/article", None)  # type: ignore[arg-type]


def test_clip_url_allows_network_in_normal_mode(monkeypatch, tmp_path):
    monkeypatch.setenv("WIKI_FORGE_PRIVACY_MODE", "normal")

    def fake_urlopen(_request):
        class Response:
            def __enter__(self):
                return self

            def __exit__(self, *_args):
                return False

            def read(self):
                return b"<html><head><title>Test</title></head><body>Body</body></html>"

        return Response()

    monkeypatch.setattr(clip2md.urllib.request, "urlopen", fake_urlopen)
    output = clip2md.clip_url("https://example.org/article", tmp_path)
    assert output.name == "test.md"
