"""Optional Gemini Notebook (NotebookLM) interop (Phase 114).

The integration is opt-in and fails closed: importing this package never
imports the unofficial ``notebooklm-py`` dependency, and no network call is
made unless the feature flag is enabled *and* credentials are configured.
"""

from .adapter import (
    ARTIFACT_EXTENSIONS,
    ARTIFACT_METHODS,
    RESEARCH_DEPTHS,
    SOURCE_KINDS,
    NotebookLmAuthError,
    NotebookLmBridge,
    NotebookLmClientPipeline,
    NotebookLmDisabled,
    NotebookLmError,
    NotebookLmFeatureUnavailable,
    NotebookLmPipeline,
    NotebookLmPipelineBridge,
    NotebookLmReplayBlocked,
    NotebookLmSettings,
    NotebookLmUnavailable,
    export_notebook,
    load_client,
    open_pipeline,
)

__all__ = [
    "ARTIFACT_EXTENSIONS",
    "ARTIFACT_METHODS",
    "RESEARCH_DEPTHS",
    "SOURCE_KINDS",
    "NotebookLmAuthError",
    "NotebookLmBridge",
    "NotebookLmClientPipeline",
    "NotebookLmDisabled",
    "NotebookLmError",
    "NotebookLmFeatureUnavailable",
    "NotebookLmPipeline",
    "NotebookLmPipelineBridge",
    "NotebookLmReplayBlocked",
    "NotebookLmSettings",
    "NotebookLmUnavailable",
    "export_notebook",
    "load_client",
    "open_pipeline",
]
