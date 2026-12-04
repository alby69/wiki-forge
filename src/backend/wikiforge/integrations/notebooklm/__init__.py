"""Optional Gemini Notebook (NotebookLM) interop (Phase 114).

The integration is opt-in and fails closed: importing this package never
imports the unofficial ``notebooklm-py`` dependency, and no network call is
made unless the feature flag is enabled *and* credentials are configured.
"""

from .adapter import (
    NotebookLmAuthError,
    NotebookLmBridge,
    NotebookLmDisabled,
    NotebookLmError,
    NotebookLmFeatureUnavailable,
    NotebookLmReplayBlocked,
    NotebookLmSettings,
    NotebookLmUnavailable,
    export_notebook,
    load_client,
)

__all__ = [
    "NotebookLmAuthError",
    "NotebookLmBridge",
    "NotebookLmDisabled",
    "NotebookLmError",
    "NotebookLmFeatureUnavailable",
    "NotebookLmReplayBlocked",
    "NotebookLmSettings",
    "NotebookLmUnavailable",
    "export_notebook",
    "load_client",
]
