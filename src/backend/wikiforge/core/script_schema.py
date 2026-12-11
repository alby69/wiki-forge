"""
script_schema.py — Dynamic Script Schema Registry & CLI Interface for Wiki-Forge.

WHAT THIS DOES
--------------
Provides a single source of truth for script schemas in Python, allowing any script
to handle `--json-schema` automatically and output its metadata as a JSON string on stdout.
"""

from __future__ import annotations

import json
import sys
from typing import Any, Dict, List, Optional


SCRIPT_SCHEMAS: Dict[str, Dict[str, Any]] = {
    "conv2md": {
        "id": "conv2md",
        "path": "scripts/conv2md.py",
        "displayName": "Convert Sources to Markdown",
        "category": "Ingestion",
        "description": "Converts PDF, EPUB, DOCX, MD, and TXT sources from input directory into raw/ Markdown notes.",
        "parameters": [
            {"name": "input", "label": "Input Directory", "type": "text", "default": "backup", "cliFlag": "--input", "description": "Source directory containing documents."},
            {"name": "output", "label": "Output Directory", "type": "text", "default": "raw", "cliFlag": "--output", "description": "Destination directory for Markdown notes."},
            {"name": "ocr", "label": "Use OCR Flag", "type": "boolean", "default": False, "cliFlag": "--ocr", "description": "Note scanned PDFs for OCR extraction."},
        ],
    },
    "enrich_cot": {
        "id": "enrich_cot",
        "path": "scripts/enrich_cot.py",
        "displayName": "Two-Step CoT Enrichment",
        "category": "Ingestion",
        "description": "Applies Two-Step Chain-of-Thought (Analysis -> Generation) enrichment on Markdown notes.",
        "parameters": [
            {"name": "input", "label": "Input Directory", "type": "text", "default": "raw", "cliFlag": "--input", "description": "Source directory containing Markdown notes."},
            {"name": "output", "label": "Output Directory", "type": "text", "default": "wiki", "cliFlag": "--output", "description": "Destination directory for enriched notes."},
        ],
    },
    "clip2md": {
        "id": "clip2md",
        "path": "scripts/clip2md.py",
        "displayName": "Web Clipper",
        "category": "Ingestion",
        "description": "Fetches HTML from a target web URL and saves clean Markdown to sources/web-clips/.",
        "parameters": [
            {"name": "url", "label": "URL to Clip", "type": "text", "required": True, "positional": True, "placeholder": "https://example.com/article", "description": "Target webpage URL."},
            {"name": "output", "label": "Output Directory", "type": "text", "default": "sources/web-clips", "cliFlag": "--output", "description": "Destination folder for web clips."},
        ],
    },
    "notebooklm_import": {
        "id": "notebooklm_import",
        "path": "scripts/notebooklm_import.py",
        "displayName": "Import NotebookLM Export",
        "category": "Ingestion",
        "description": "Imports NotebookLM Markdown export files with OKF v0.2 frontmatter metadata.",
        "parameters": [
            {"name": "input_file", "label": "Export File Path", "type": "text", "required": True, "positional": True, "placeholder": "sources/notebooklm-export.md", "description": "Path to exported .md file."},
            {"name": "source", "label": "Source Name", "type": "text", "default": "NotebookLM Session", "cliFlag": "--source", "description": "Descriptive title for the source."},
            {"name": "output_dir", "label": "Output Directory", "type": "text", "default": "raw", "cliFlag": "--output-dir", "description": "Destination folder for imported note."},
        ],
    },
    "notebooklm_sync": {
        "id": "notebooklm_sync",
        "path": "scripts/notebooklm_sync.py",
        "displayName": "Gemini Notebook Export (optional)",
        "category": "Ingestion",
        "description": "Exports a Gemini Notebook (NotebookLM) read-only into raw/notebooklm/ via the optional notebooklm-py extra; outputs stay draft and untrusted.",
        "parameters": [
            {"name": "notebook_id", "label": "Notebook ID", "type": "text", "cliFlag": "--notebook-id", "placeholder": "notebook id", "description": "Notebook to export (required unless status is requested)."},
            {"name": "output_dir", "label": "Export Directory", "type": "text", "default": "raw/notebooklm", "cliFlag": "--output-dir", "description": "Destination root for the read-only projection."},
            {"name": "status", "label": "Status Only", "type": "boolean", "default": False, "cliFlag": "--status", "description": "Report enabled/installed/auth state without network calls."},
            {"name": "force", "label": "Force Replay After Reconciliation", "type": "boolean", "default": False, "cliFlag": "--force", "description": "Allow replay of a non-idempotent operation previously left UNKNOWN; use only after manual reconciliation."},
        ],
    },
    "notebooklm_pipeline": {
        "id": "notebooklm_pipeline",
        "path": "scripts/notebooklm_pipeline.py",
        "displayName": "Gemini Notebook Pipeline (optional)",
        "category": "Ingestion",
        "description": "Opt-in, draft-only Gemini Notebook (NotebookLM) lifecycle: preflight/create/sources/research/chat/artifacts/export/reimport via notebooklm-py; never writes to wiki/.",
        "parameters": [
            {"name": "action", "label": "Action", "type": "select", "default": "status", "cliFlag": "--action", "options": ["status", "preflight", "create", "list", "add-url", "add-text", "add-file", "wait-source", "research", "ask", "note", "artifact", "mind-map", "export", "reimport"], "description": "Pipeline operation; status/preflight are read-only and work without credentials."},
            {"name": "notebook_id", "label": "Notebook ID", "type": "text", "cliFlag": "--notebook-id", "placeholder": "notebook id", "description": "Remote notebook id (required by every mutating action)."},
            {"name": "title", "label": "Title", "type": "text", "cliFlag": "--title", "description": "Notebook, source or note title."},
            {"name": "url", "label": "Source URL", "type": "text", "cliFlag": "--url", "placeholder": "https://example.com/paper", "description": "URL source; validated against SSRF/private hosts."},
            {"name": "text", "label": "Text Source", "type": "text", "cliFlag": "--text", "description": "Pasted text source; secrets are redacted before upload and storage."},
            {"name": "text_file", "label": "Text Source File", "type": "text", "cliFlag": "--text-file", "placeholder": "sources/notes.txt", "description": "Read the text source from a file instead of --text."},
            {"name": "file", "label": "File Source", "type": "text", "cliFlag": "--file", "placeholder": "sources/paper.pdf", "description": "Local file to upload as a source."},
            {"name": "source_id", "label": "Source ID", "type": "text", "cliFlag": "--source-id", "description": "Source id used by wait-source."},
            {"name": "query", "label": "Research Query", "type": "text", "cliFlag": "--query", "description": "Research query for fast/deep research."},
            {"name": "depth", "label": "Research Depth", "type": "select", "default": "fast", "cliFlag": "--depth", "options": ["fast", "deep"], "description": "Research depth."},
            {"name": "persona", "label": "Chat Persona", "type": "text", "cliFlag": "--persona", "description": "Optional custom persona for chat.ask."},
            {"name": "question", "label": "Chat Question", "type": "text", "cliFlag": "--question", "description": "Question for chat.ask."},
            {"name": "content", "label": "Note Content", "type": "text", "cliFlag": "--content", "description": "Content for notes.create."},
            {"name": "content_file", "label": "Note Content File", "type": "text", "cliFlag": "--content-file", "placeholder": "sources/note.md", "description": "Read note content from a file."},
            {"name": "kind", "label": "Artifact Kind", "type": "select", "cliFlag": "--kind", "options": ["audio", "video", "slide_deck", "infographic", "quiz", "flashcards", "report", "data_table", "mind_map"], "description": "Artifact to generate; download and mapping are draft-only."},
            {"name": "instructions", "label": "Artifact Instructions", "type": "text", "cliFlag": "--instructions", "description": "Optional instructions for the artifact generator."},
            {"name": "no_wait", "label": "Do Not Wait", "type": "boolean", "default": False, "cliFlag": "--no-wait", "description": "Return after submission instead of waiting for completion."},
            {"name": "no_auto_import", "label": "Disable Research Auto-Import", "type": "boolean", "default": False, "cliFlag": "--no-auto-import", "description": "Do not auto-import research sources."},
            {"name": "timeout", "label": "Wait Timeout (s)", "type": "number", "cliFlag": "--timeout", "description": "Remote wait timeout in seconds."},
            {"name": "output_dir", "label": "Export Directory", "type": "text", "default": "raw/notebooklm", "cliFlag": "--output-dir", "description": "Destination root for draft outputs."},
            {"name": "force", "label": "Force Replay After Reconciliation", "type": "boolean", "default": False, "cliFlag": "--force", "description": "Allow replay of a non-idempotent operation previously left UNKNOWN."},
        ],
    },
    "migrate_to_okf": {
        "id": "migrate_to_okf",
        "path": "scripts/migrate_to_okf.py",
        "displayName": "Migrate to OKF v0.2",
        "category": "OKF Maintenance",
        "description": "One-shot migration converting existing wiki Markdown files to OKF v0.2 compliant frontmatter.",
        "parameters": [
            {"name": "confirm", "label": "Confirm Migration (Danger / Backup first)", "type": "boolean", "default": False, "required": True, "cliFlag": "--confirm", "description": "Check to acknowledge irreversible frontmatter migration."},
            {"name": "wiki_dir", "label": "Wiki Directory (optional)", "type": "text", "default": "", "cliFlag": "--wiki-dir", "placeholder": "auto → wiki del progetto selezionato", "description": "Target wiki dir."},
        ],
    },
    "okf_lint": {
        "id": "okf_lint",
        "path": "scripts/okf_lint.py",
        "displayName": "Lint OKF Bundle",
        "category": "OKF Maintenance",
        "description": "Validates frontmatter structure, required fields, and index compliance across all notes.",
        "parameters": [
            {"name": "wiki_dir", "label": "Wiki Directory", "type": "text", "default": "wiki", "positional": True, "description": "Path to target wiki directory."},
        ],
    },
    "okf_log": {
        "id": "okf_log",
        "path": "scripts/okf_log.py",
        "displayName": "Append OKF Log Entry",
        "category": "OKF Maintenance",
        "description": "Appends a new entry to the OKF wiki update log (wiki/log.md).",
        "parameters": [
            {"name": "wiki_dir", "label": "Wiki Directory", "type": "text", "default": "wiki", "positional": True, "description": "Path to target wiki directory."},
            {"name": "message", "label": "Log Message", "type": "text", "required": True, "positional": True, "placeholder": "Descriptive summary of changes", "description": "Details of the update."},
            {"name": "type", "label": "Log Type", "type": "select", "default": "Update", "cliFlag": "--type", "options": ["Update", "Creation", "Deprecation", "Initialization"], "description": "Category keyword for the log entry."},
            {"name": "date", "label": "Date (YYYY-MM-DD)", "type": "text", "cliFlag": "--date", "placeholder": "Today (UTC)", "description": "Optional override date."},
        ],
    },
    "okf_reindex": {
        "id": "okf_reindex",
        "path": "scripts/okf_reindex.py",
        "displayName": "Regenerate OKF Indexes",
        "category": "OKF Maintenance",
        "description": "Regenerates master index.md and thematic folder indexes according to OKF §8.",
        "parameters": [
            {"name": "wiki_dir", "label": "Wiki Directory", "type": "text", "default": "wiki", "positional": True, "description": "Path to target wiki directory."},
        ],
    },
    "okf_stats": {
        "id": "okf_stats",
        "path": "scripts/okf_stats.py",
        "displayName": "OKF Bundle Analytics",
        "category": "OKF Maintenance",
        "description": "Generates OKF bundle analytics report covering note types, statuses, and trust tiers.",
        "parameters": [
            {"name": "wiki_dir", "label": "Wiki Directory", "type": "text", "default": "wiki", "positional": True, "description": "Path to target wiki directory."},
        ],
    },
    "wiki_stats": {
        "id": "wiki_stats",
        "path": "scripts/wiki_stats.py",
        "displayName": "Global Wiki Statistics",
        "category": "Analysis & Metrics",
        "description": "Calculates global wiki statistics and updates docs/riferimenti/METRICS.md.",
        "parameters": [],
    },
    "maturity_calculator": {
        "id": "maturity_calculator",
        "path": "scripts/maturity_calculator.py",
        "displayName": "Calculate Maturity Score",
        "category": "Analysis & Metrics",
        "description": "Calculates and updates Maturity Index scores (0-100) for wiki notes.",
        "parameters": [
            {"name": "path", "label": "Target Path", "type": "text", "default": "wiki", "positional": True, "description": "Path to note file or wiki directory."},
            {"name": "write", "label": "Write to Frontmatter", "type": "boolean", "default": False, "cliFlag": "--write", "description": "Persist maturity scores directly into Markdown YAML."},
            {"name": "dry_run", "label": "Dry Run Mode", "type": "boolean", "default": False, "cliFlag": "--dry-run", "description": "Display calculation preview without writing."},
            {"name": "min_score", "label": "Min Score Filter", "type": "number", "default": 0, "cliFlag": "--min-score", "description": "Filter output by minimum maturity score."},
        ],
    },
    "check_docs_sync": {
        "id": "check_docs_sync",
        "path": "scripts/check_docs_sync.py",
        "displayName": "Verify Docs & Skills Sync",
        "category": "Analysis & Metrics",
        "description": "Verifies consistency between skills, the canonical command catalog, semantic help refs and the docs wiki projection.",
        "parameters": [
            {"name": "fix", "label": "Refresh semantic hashes", "type": "boolean", "default": False, "cliFlag": "--fix", "description": "Update stale DOC_BLOCK_REF hashes in docs/help/ before checking."},
        ],
    },
    "suggest_tags": {
        "id": "suggest_tags",
        "path": "scripts/suggest_tags.py",
        "displayName": "Suggest Taxonomy Tags",
        "category": "Taxonomy",
        "description": "Suggests taxonomy tags for notes using controlled vocabulary (RAKE / KeyBERT).",
        "parameters": [
            {"name": "all", "label": "Process Entire Wiki", "type": "boolean", "default": True, "cliFlag": "--all", "description": "Batch process all notes in wiki directory."},
            {"name": "file", "label": "Single Note Path", "type": "text", "positional": True, "placeholder": "wiki/concept.md", "description": "Single note file path."},
            {"name": "wiki", "label": "Wiki Directory", "type": "text", "default": "wiki", "cliFlag": "--wiki", "description": "Path to wiki folder."},
            {"name": "write", "label": "Write Frontmatter", "type": "boolean", "default": False, "cliFlag": "--write", "description": "Write suggested tags into Markdown frontmatter."},
            {"name": "top", "label": "Max Tags", "type": "number", "default": 6, "cliFlag": "--top", "description": "Maximum number of tags to retain."},
            {"name": "semantic", "label": "Semantic Mode (KeyBERT)", "type": "boolean", "default": False, "cliFlag": "--semantic", "description": "Use KeyBERT semantic embeddings if installed."},
        ],
    },
    "schema_infer": {
        "id": "schema_infer",
        "path": "scripts/schema_infer.py",
        "displayName": "Infer Domain Schema",
        "category": "Knowledge Engineering",
        "description": "Scans wiki pages and proposes a [schema] TOML block of types, fields, and relations.",
        "parameters": [
            {"name": "project", "label": "Project ID", "type": "text", "cliFlag": "--project", "description": "Project ID."},
            {"name": "wiki_dir", "label": "Wiki Directory", "type": "text", "default": "wiki", "cliFlag": "--wiki-dir", "description": "Override wiki directory path."},
        ],
    },
    "schema_lint": {
        "id": "schema_lint",
        "path": "scripts/schema_lint.py",
        "displayName": "Lint Schema Constraints",
        "category": "Knowledge Engineering",
        "description": "Validates wiki pages against the [schema] defined in config.toml.",
        "parameters": [
            {"name": "project", "label": "Project ID", "type": "text", "cliFlag": "--project", "description": "Project ID."},
            {"name": "wiki_dir", "label": "Wiki Directory", "type": "text", "default": "wiki", "cliFlag": "--wiki-dir", "description": "Override wiki directory path."},
            {"name": "strict", "label": "Strict Mode Flag", "type": "boolean", "default": False, "cliFlag": "--strict", "description": "Treat violations as errors."},
            {"name": "path", "label": "Path Pattern Filter", "type": "text", "cliFlag": "--path", "description": "Filter pages by path pattern."},
            {"name": "config", "label": "Config Path", "type": "text", "cliFlag": "--config", "description": "Override config.toml path."},
        ],
    },
    "generate_thesis": {
        "id": "generate_thesis",
        "path": "scripts/generate_thesis.py",
        "displayName": "Compile Thesis Draft",
        "category": "Thesis & Study",
        "description": "Aggregates wiki notes and chapter syntheses into a single compiled thesis draft.",
        "parameters": [
            {"name": "wiki_dir", "label": "Wiki Directory", "type": "text", "default": "wiki", "cliFlag": "--wiki-dir", "description": "Path to target wiki directory."},
            {"name": "output", "label": "Output Path", "type": "text", "default": "output/thesis_compiled.md", "cliFlag": "--output", "description": "Destination path for compiled Markdown."},
            {"name": "min_maturity", "label": "Min Maturity Score", "type": "number", "default": 0, "cliFlag": "--min-maturity", "description": "Filter included notes by minimum maturity."},
            {"name": "title", "label": "Thesis Title", "type": "text", "default": "Thesis Draft", "cliFlag": "--title", "description": "Title header for the compiled document."},
            {"name": "bibliography", "label": "Bibliography File", "type": "text", "default": "", "cliFlag": "--bibliography", "placeholder": "output/refs.bib", "description": "BibTeX, CSL-JSON or Zotero JSON used to resolve [@cite_key] references."},
            {"name": "bibliography_json", "label": "CSL-JSON Output", "type": "text", "default": "", "cliFlag": "--bibliography-json", "placeholder": "auto: <output>_bibliography.json", "description": "Normalised CSL-JSON file for PDF/DOCX export."},
            {"name": "citations", "label": "Citation Mode", "type": "select", "default": "resolve", "cliFlag": "--citations", "options": ["resolve", "keep"], "description": "Resolve [@key] to author-year or keep Pandoc citations for citeproc."},
            {"name": "no_bibliography", "label": "Omit Bibliography Section", "type": "boolean", "default": False, "cliFlag": "--no-bibliography", "description": "Do not append the rendered bibliography section."},
            {"name": "bibliography_section", "label": "Force Bibliography Section", "type": "boolean", "default": False, "cliFlag": "--bibliography-section", "description": "Append the section even with --citations keep."},
            {"name": "csl", "label": "CSL Style", "type": "text", "default": "", "cliFlag": "--csl", "placeholder": "templates/print/csl/apa.csl", "description": "CSL style recorded for the export step."},
        ],
    },
    "import_bibliography": {
        "id": "import_bibliography",
        "path": "scripts/import_bibliography.py",
        "displayName": "Import Bibliography",
        "category": "Thesis & Study",
        "description": "Imports BibTeX, CSL-JSON or Zotero JSON into a wiki note with cite_keys and a CSL-JSON sidecar.",
        "parameters": [
            {"name": "input", "label": "Bibliography File", "type": "text", "required": True, "positional": True, "placeholder": "sources/refs.bib", "description": "BibTeX, CSL-JSON or Zotero JSON file."},
            {"name": "output", "label": "Output Wiki Note", "type": "text", "default": "wiki/bibliography.md", "cliFlag": "--output", "description": "Destination Markdown note."},
            {"name": "format", "label": "Input Format", "type": "select", "default": "auto", "cliFlag": "--format", "options": ["auto", "bibtex", "csl-json", "zotero"], "description": "Input format; auto-detected by default."},
            {"name": "bibliography_json", "label": "CSL-JSON Output", "type": "text", "default": "", "cliFlag": "--bibliography-json", "placeholder": "output/bibliography.json", "description": "Optional normalised CSL-JSON file for Pandoc."},
            {"name": "title", "label": "Note Title", "type": "text", "default": "Bibliography", "cliFlag": "--title", "description": "Title of the generated bibliography note."},
            {"name": "status", "label": "Note Status", "type": "text", "default": "draft", "cliFlag": "--status", "description": "OKF status of the generated note."},
        ],
    },
    "export_thesis_pdf": {
        "id": "export_thesis_pdf",
        "path": "scripts/export_thesis_pdf.py",
        "displayName": "Export Thesis to PDF",
        "category": "Thesis & Study",
        "description": "Exports compiled thesis Markdown to PDF format via Pandoc, with optional CSL citeproc.",
        "parameters": [
            {"name": "input", "label": "Input Markdown Path", "type": "text", "default": "output/thesis_compiled.md", "cliFlag": "--input", "description": "Source compiled thesis Markdown file."},
            {"name": "output", "label": "Output PDF Path", "type": "text", "default": "output/thesis_final.pdf", "cliFlag": "--output", "description": "Destination PDF file path."},
            {"name": "engine", "label": "PDF Engine", "type": "select", "default": "xelatex", "cliFlag": "--engine", "options": ["xelatex", "pdflatex", "wkhtmltopdf", "weasyprint"], "description": "Pandoc PDF rendering engine."},
            {"name": "bibliography", "label": "CSL-JSON Bibliography", "type": "text", "default": "", "cliFlag": "--bibliography", "placeholder": "auto: <input>_bibliography.json", "description": "CSL-JSON used by citeproc when the Markdown keeps [@key] markers."},
            {"name": "csl", "label": "CSL Style", "type": "text", "default": "", "cliFlag": "--csl", "placeholder": "templates/print/csl/apa.csl", "description": "CSL style file for citeproc."},
            {"name": "template", "label": "Pandoc Template", "type": "text", "default": "", "cliFlag": "--template", "placeholder": "templates/print/thesis.latex", "description": "Pandoc template used for the PDF."},
            {"name": "title", "label": "Document Title", "type": "text", "default": "", "cliFlag": "--title", "description": "Optional title metadata."},
            {"name": "author", "label": "Document Author", "type": "text", "default": "", "cliFlag": "--author", "description": "Optional author metadata."},
            {"name": "no_toc", "label": "Disable TOC", "type": "boolean", "default": False, "cliFlag": "--no-toc", "description": "Disable automatic Table of Contents generation."},
        ],
    },
    "export_docx": {
        "id": "export_docx",
        "path": "scripts/export_docx.py",
        "displayName": "Export Thesis to DOCX",
        "category": "Thesis & Study",
        "description": "Exports compiled thesis or wiki Markdown to DOCX via Pandoc, with optional CSL citeproc.",
        "parameters": [
            {"name": "input", "label": "Input Markdown Path", "type": "text", "default": "output/thesis_compiled.md", "cliFlag": "--input", "description": "Source compiled Markdown file."},
            {"name": "output", "label": "Output DOCX Path", "type": "text", "default": "output/thesis_final.docx", "cliFlag": "--output", "description": "Destination DOCX file path."},
            {"name": "bibliography", "label": "CSL-JSON Bibliography", "type": "text", "default": "", "cliFlag": "--bibliography", "placeholder": "auto: <input>_bibliography.json", "description": "CSL-JSON used by citeproc when the Markdown keeps [@key] markers."},
            {"name": "csl", "label": "CSL Style", "type": "text", "default": "", "cliFlag": "--csl", "placeholder": "templates/print/csl/apa.csl", "description": "CSL style file for citeproc."},
            {"name": "reference_doc", "label": "Word Reference Document", "type": "text", "default": "", "cliFlag": "--reference-doc", "placeholder": "templates/print/reference.docx", "description": "Optional Pandoc reference document for Word styles."},
            {"name": "title", "label": "Document Title", "type": "text", "default": "", "cliFlag": "--title", "description": "Optional title metadata."},
            {"name": "author", "label": "Document Author", "type": "text", "default": "", "cliFlag": "--author", "description": "Optional author metadata."},
            {"name": "no_toc", "label": "Disable TOC", "type": "boolean", "default": False, "cliFlag": "--no-toc", "description": "Disable automatic Table of Contents generation."},
        ],
    },
    "export_static_site": {
        "id": "export_static_site",
        "path": "scripts/export_static_site.py",
        "displayName": "Export Static Site",
        "category": "Thesis & Study",
        "description": "Exports only stable notes with local search, a wikilink graph and Obsidian-compatible Markdown copies.",
        "parameters": [
            {"name": "wiki", "label": "Wiki Directory", "type": "text", "default": "wiki", "cliFlag": "--wiki", "description": "Source wiki directory."},
            {"name": "output", "label": "Output Directory", "type": "text", "default": "output/static-site", "cliFlag": "--output", "description": "Destination directory for the static site."},
            {"name": "title", "label": "Site Title", "type": "text", "default": "Wiki-Forge", "cliFlag": "--title", "description": "Title shown on the static index page."},
        ],
    },
    "wizard": {
        "id": "wizard",
        "path": "scripts/wizard.py",
        "displayName": "Domain Setup Wizard",
        "category": "Wizard",
        "description": "Interactive domain setup wizard for academic, business, research, creative, or thesis workflows.",
        "parameters": [
            {"name": "preset", "label": "Domain Preset", "type": "select", "default": "academic", "cliFlag": "--preset", "options": ["academic", "business", "research", "creative", "existing", "thesis"], "description": "Scenario preset configuration."},
        ],
    },
    "voice_ingest": {
        "id": "voice_ingest",
        "path": "scripts/voice_ingest.py",
        "displayName": "Voice & Multimedia Ingest",
        "category": "Ingestion",
        "description": "Converts audio dictations or text transcriptions into structured OKF v0.2 notes.",
        "parameters": [
            {"name": "file", "label": "Audio / Transcript File Path", "type": "text", "required": True, "positional": True, "placeholder": "sources/dictation.mp3", "description": "Path to audio or transcript file."},
            {"name": "output", "label": "Output Directory", "type": "text", "default": "raw", "cliFlag": "--output", "description": "Destination directory for generated Markdown note."},
            {"name": "title", "label": "Note Title", "type": "text", "cliFlag": "--title", "placeholder": "Voice Note Title", "description": "Optional custom title."},
        ],
    },
    "export_semantic": {
        "id": "export_semantic",
        "path": "scripts/export_semantic.py",
        "displayName": "Semantic RDF Exporter (JSON-LD/TTL)",
        "category": "Knowledge Engineering",
        "description": "Exports OKF v0.2 knowledge base notes into W3C standard RDF formats (JSON-LD and Turtle).",
        "parameters": [
            {"name": "wiki_dir", "label": "Wiki Directory", "type": "text", "default": "wiki", "cliFlag": "--wiki-dir", "description": "Path to target wiki folder."},
            {"name": "output_dir", "label": "Output Directory", "type": "text", "default": "output", "cliFlag": "--output-dir", "description": "Destination folder for JSON-LD and TTL files."},
        ],
    },
    "ontology_rules": {
        "id": "ontology_rules",
        "path": "scripts/ontology_rules.py",
        "displayName": "Ontology Rule Engine",
        "category": "Knowledge Engineering",
        "description": "Validates logical ontology constraints.",
        "parameters": [
            {"name": "wiki_dir", "label": "Wiki Directory", "type": "text", "default": "wiki", "positional": True, "description": "Path to target wiki folder."},
            {"name": "strict", "label": "Strict Mode Flag", "type": "boolean", "default": False, "cliFlag": "--strict", "description": "Return error code if rule violations are found."},
        ],
    },
    "cq_validator": {
        "id": "cq_validator",
        "path": "scripts/cq_validator.py",
        "displayName": "Competency Questions Engine",
        "category": "Knowledge Engineering",
        "description": "Validates knowledge base coverage against natural language Competency Questions (CQ).",
        "parameters": [
            {"name": "wiki_dir", "label": "Wiki Directory", "type": "text", "default": "wiki", "cliFlag": "--wiki-dir", "description": "Path to target wiki folder."},
            {"name": "cq_file", "label": "CQ File Path", "type": "text", "default": "wiki/competency_questions.md", "cliFlag": "--cq-file", "description": "Path to Markdown competency questions file."},
            {"name": "output", "label": "Report Output Path", "type": "text", "default": "output/cq_validation_report.md", "cliFlag": "--output", "description": "Destination path for markdown report."},
        ],
    },
    "odp_suggester": {
        "id": "odp_suggester",
        "path": "scripts/odp_suggester.py",
        "displayName": "ODP Pattern Suggester",
        "category": "Knowledge Engineering",
        "description": "Scans informal note properties and suggests formal Ontology Design Patterns (ODP).",
        "parameters": [
            {"name": "wiki_dir", "label": "Wiki Directory", "type": "text", "default": "wiki", "cliFlag": "--wiki-dir", "description": "Path to target wiki folder."},
            {"name": "catalog", "label": "ODP Catalog Path", "type": "text", "default": "config/odp_catalog.json", "cliFlag": "--catalog", "description": "Path to JSON ODP catalog."},
        ],
    },
    "neuro_symbolic_check": {
        "id": "neuro_symbolic_check",
        "path": "scripts/neuro_symbolic_check.py",
        "displayName": "Neuro-Symbolic Consistency Check",
        "category": "Knowledge Engineering",
        "description": "Checks logical contradictions and infers missing semantic links across the knowledge graph.",
        "parameters": [
            {"name": "wiki_dir", "label": "Wiki Directory", "type": "text", "default": "wiki", "cliFlag": "--wiki-dir", "description": "Path to target wiki folder."},
            {"name": "output", "label": "Report Output Path", "type": "text", "default": "output/neuro_symbolic_report.md", "cliFlag": "--output", "description": "Destination path for markdown report."},
        ],
    },
    "ke_maturity": {
        "id": "ke_maturity",
        "path": "scripts/ke_maturity.py",
        "displayName": "KE Maturity Assessment",
        "category": "Knowledge Engineering",
        "description": "Assesses knowledge base platform maturity across 6 dimensions (L1-L4).",
        "parameters": [
            {"name": "wiki_dir", "label": "Wiki Directory", "type": "text", "default": "wiki", "cliFlag": "--wiki-dir", "description": "Path to target wiki folder."},
            {"name": "output", "label": "Report Output Path", "type": "text", "default": "output/ke_maturity_report.md", "cliFlag": "--output", "description": "Destination path for markdown report."},
        ],
    },
    "graph_analytics": {
        "id": "graph_analytics",
        "path": "scripts/graph_analytics.py",
        "displayName": "Graph Louvain Analytics & Insights",
        "category": "Analysis & Metrics",
        "description": "Performs Louvain community detection and surfaces surprising links.",
        "parameters": [
            {"name": "wiki_dir", "label": "Wiki Directory", "type": "text", "default": "wiki", "cliFlag": "--wiki-dir", "description": "Path to target wiki directory."},
        ],
    },
    "docs_wiki_drift": {
        "id": "docs_wiki_drift",
        "path": "scripts/docs_wiki_drift.py",
        "displayName": "Docs/Wiki Drift Report & Regenerate",
        "category": "Knowledge Engineering",
        "description": "Compares docs/ with the committed OKF wiki projection and regenerates it to remove drift; curated notes are preserved. Use --check for a read-only report with rationale and sources.",
        "parameters": [
            {"name": "docs_dir", "label": "Docs Directory", "type": "text", "default": "docs", "cliFlag": "--docs-dir", "description": "Documentation source directory (resolved against the repository root)."},
            {"name": "wiki_dir", "label": "Wiki Directory", "type": "text", "default": "projects/wikiforge/wiki", "cliFlag": "--wiki-dir", "description": "Generated OKF wiki directory (resolved against the repository root)."},
            {"name": "check", "label": "Check Only (read-only)", "type": "boolean", "default": False, "cliFlag": "--check", "description": "Only report drift, do not write to the wiki."},
        ],
    },
    "wiki_program_change_propose": {
        "id": "wiki_program_change_propose",
        "path": "scripts/wiki_program_change_propose.py",
        "displayName": "Stage Program Change Proposal",
        "category": "Knowledge Engineering",
        "description": "Fase 76 (read-only): validate a wiki-grounded program change proposal and stage it for F6 approval. Never writes program files.",
        "parameters": [
            {"name": "proposal", "label": "Proposal File", "type": "text", "default": "output/program-changes/proposal.json", "cliFlag": "--proposal", "description": "JSON proposal with rationale, sources and wiki-edit style edits."},
            {"name": "stage_dir", "label": "Stage Directory", "type": "text", "default": "output/program-changes", "cliFlag": "--stage-dir", "description": "Directory for pending proposal records."},
            {"name": "project", "label": "Project", "type": "text", "default": "wikiforge", "cliFlag": "--project", "description": "Project recorded in the proposal provenance."},
        ],
    },
    "wiki_program_change_apply": {
        "id": "wiki_program_change_apply",
        "path": "scripts/wiki_program_change_apply.py",
        "displayName": "Apply Approved Program Change",
        "category": "Knowledge Engineering",
        "description": "Fase 76 (mutating, F6-only): apply a staged program change with snapshots, human reviewer and audit. Hard-blocked from automatic execution.",
        "parameters": [
            {"name": "proposal", "label": "Proposal File", "type": "text", "default": "output/program-changes/proposal.json", "cliFlag": "--proposal", "description": "JSON proposal previously staged by the propose step."},
            {"name": "reviewer", "label": "Human Reviewer", "type": "text", "default": "human:alby69", "cliFlag": "--reviewer", "description": "Canonical actor authorising the change (human:<id> by default; process:<id> only with the F6-only flag)."},
            {"name": "confirm", "label": "Confirm Human Approval (F6)", "type": "boolean", "default": False, "cliFlag": "--confirm", "description": "Required explicit confirmation; injected only after F6 approval."},
            {"name": "allow_process_actor", "label": "Allow Server Process Actor (B5/F6)", "type": "boolean", "default": False, "cliFlag": "--allow-process-actor", "description": "B5: server-injected only. Accepts a canonical process:<id> reviewer; never accepted from generic job args."},
            {"name": "stage_dir", "label": "Stage Directory", "type": "text", "default": "output/program-changes", "cliFlag": "--stage-dir", "description": "Directory containing the staged proposal records."},
            {"name": "project", "label": "Project", "type": "text", "default": "wikiforge", "cliFlag": "--project", "description": "Project scope (accepted for provenance compatibility)."},
        ],
    },
}

# S0 — automation/safety metadata. This mapping is merged into SCRIPT_SCHEMAS so
# the Python registry, the generated TypeScript registry, the /api/scripts/list
# payload and docs/riferimenti/SCRIPT_AUTOMATION_REFERENCE.md all share ONE definition.
# Rule: anything that writes outside output/ is disabled by default and always
# goes through the F5/F6 approval gate when scheduled. `argSafety` contains
# arg-dependent overrides (e.g. `docs_wiki_drift --check` is read-only) so the
# Policy Agent classifies the effective invocation, not just the script id.
SCRIPT_AUTOMATION: Dict[str, Dict[str, Any]] = {
    "conv2md": {"safety": "workspace", "schedulable": True, "enabledDefault": False, "defaultSchedule": "0 1 * * *", "defaultArgs": {}, "requires": [], "notes": "Scrive in raw/: abilitare solo con approvazione F6."},
    "enrich_cot": {"safety": "wiki-write", "schedulable": True, "enabledDefault": False, "defaultSchedule": "0 2 * * *", "defaultArgs": {}, "requires": ["llm"], "notes": "Scrive note nella wiki: sempre F6."},
    "clip2md": {"safety": "workspace", "schedulable": True, "enabledDefault": False, "defaultSchedule": "0 1 * * 0", "defaultArgs": {}, "requires": ["network"], "notes": "Scarica URL esterni e scrive in sources/web-clips/."},
    "notebooklm_import": {"safety": "workspace", "schedulable": True, "enabledDefault": False, "defaultSchedule": "10 1 * * 0", "defaultArgs": {}, "requires": [], "notes": "Crea note in raw/ da export NotebookLM."},
    "notebooklm_sync": {"safety": "workspace", "schedulable": False, "enabledDefault": False, "defaultSchedule": "0 1 * * 0", "defaultArgs": {"status": False}, "requires": ["network"], "notes": "Extra opzionale notebooklm-py: scrive solo in raw/notebooklm/ con status draft; non schedulabile senza auth refresh robusto."},
    "notebooklm_pipeline": {"safety": "workspace", "schedulable": False, "enabledDefault": False, "defaultSchedule": "0 1 * * 0", "defaultArgs": {"action": "status"}, "requires": ["network"], "notes": "Extra opzionale notebooklm-py: create/sources/research/chat/artifacts in raw/notebooklm/ con status draft; reimport solo pianificato, mai stable automatico."},
    "migrate_to_okf": {"safety": "blocked", "schedulable": False, "enabledDefault": False, "defaultSchedule": "", "defaultArgs": {}, "requires": [], "notes": "Migrazione irreversibile del frontmatter: solo manuale."},
    "okf_lint": {"safety": "read-only", "schedulable": True, "enabledDefault": True, "defaultSchedule": "0 2 * * *", "defaultArgs": {}, "requires": [], "notes": "Valida frontmatter e bundle OKF v0.2."},
    "okf_log": {"safety": "wiki-write", "schedulable": True, "enabledDefault": False, "defaultSchedule": "0 6 * * *", "defaultArgs": {"type": "Update"}, "requires": [], "notes": "Accoda a wiki/log.md: richiede F6."},
    "okf_reindex": {"safety": "wiki-write", "schedulable": True, "enabledDefault": False, "defaultSchedule": "10 6 * * *", "defaultArgs": {}, "requires": [], "notes": "Rigenera wiki/index.md e indici tematici: richiede F6."},
    "okf_stats": {"safety": "read-only", "schedulable": True, "enabledDefault": True, "defaultSchedule": "10 2 * * *", "defaultArgs": {}, "requires": [], "notes": "Report statistiche OKF."},
    "wiki_stats": {"safety": "workspace", "schedulable": True, "enabledDefault": False, "defaultSchedule": "20 6 * * 1", "defaultArgs": {}, "requires": [], "notes": "Aggiorna docs/riferimenti/METRICS.md: richiede F6."},
    "maturity_calculator": {"safety": "wiki-write", "schedulable": True, "enabledDefault": False, "defaultSchedule": "30 6 * * 1", "defaultArgs": {"path": "wiki"}, "requires": [], "notes": "Con --write modifica il frontmatter: richiede F6.", "argSafety": [{"when": {"write": True}, "safety": "wiki-write"}]},
    "check_docs_sync": {"safety": "read-only", "schedulable": True, "enabledDefault": True, "defaultSchedule": "0 6 * * 1", "defaultArgs": {}, "requires": [], "notes": "Con --fix riscrive docs/help/: in quel caso diventa workspace.", "argSafety": [{"when": {"fix": True}, "safety": "workspace"}]},
    "suggest_tags": {"safety": "wiki-write", "schedulable": True, "enabledDefault": False, "defaultSchedule": "40 6 * * 1", "defaultArgs": {"all": True, "wiki": "wiki"}, "requires": [], "notes": "Con --write modifica il frontmatter: richiede F6.", "argSafety": [{"when": {"write": True}, "safety": "wiki-write"}]},
    "schema_infer": {"safety": "read-only", "schedulable": True, "enabledDefault": True, "defaultSchedule": "20 2 * * *", "defaultArgs": {}, "requires": [], "notes": "Propone uno schema senza scrivere."},
    "schema_lint": {"safety": "read-only", "schedulable": True, "enabledDefault": True, "defaultSchedule": "30 2 * * *", "defaultArgs": {}, "requires": [], "notes": "Valida le note rispetto a config.toml."},
    "generate_thesis": {"safety": "report", "schedulable": True, "enabledDefault": True, "defaultSchedule": "0 4 * * 0", "defaultArgs": {}, "requires": [], "notes": "Scrive output/thesis_compiled.md e il sidecar CSL-JSON quando richiesto."},
    "import_bibliography": {"safety": "workspace", "schedulable": False, "enabledDefault": False, "defaultSchedule": "0 5 * * 1", "defaultArgs": {}, "requires": [], "notes": "Scrive una nota bibliografica e l'eventuale CSL-JSON."},
    "export_thesis_pdf": {"safety": "report", "schedulable": True, "enabledDefault": True, "defaultSchedule": "30 4 * * 0", "defaultArgs": {}, "requires": ["pandoc"], "notes": "Scrive output/thesis_final.pdf via Pandoc, con citeproc opzionale."},
    "export_docx": {"safety": "report", "schedulable": True, "enabledDefault": True, "defaultSchedule": "45 4 * * 0", "defaultArgs": {}, "requires": ["pandoc"], "notes": "Scrive output/thesis_final.docx via Pandoc."},
    "export_static_site": {"safety": "report", "schedulable": True, "enabledDefault": True, "defaultSchedule": "0 5 * * 0", "defaultArgs": {}, "requires": [], "notes": "Scrive solo note stable con ricerca e grafo in output/static-site/."},
    "wizard": {"safety": "blocked", "schedulable": False, "enabledDefault": False, "defaultSchedule": "", "defaultArgs": {}, "requires": ["tty"], "notes": "Interattivo: non schedulabile."},
    "voice_ingest": {"safety": "workspace", "schedulable": True, "enabledDefault": False, "defaultSchedule": "20 1 * * 0", "defaultArgs": {}, "requires": [], "notes": "Crea note da audio/trascrizioni in raw/."},
    "export_semantic": {"safety": "report", "schedulable": True, "enabledDefault": True, "defaultSchedule": "0 3 * * 0", "defaultArgs": {}, "requires": [], "notes": "Esporta RDF in output/."},
    "ontology_rules": {"safety": "read-only", "schedulable": True, "enabledDefault": True, "defaultSchedule": "40 2 * * *", "defaultArgs": {}, "requires": [], "notes": "Controlla cicli e coerenza ontologica."},
    "cq_validator": {"safety": "report", "schedulable": True, "enabledDefault": True, "defaultSchedule": "0 3 * * 1", "defaultArgs": {}, "requires": [], "notes": "Scrive output/cq_validation_report.md."},
    "odp_suggester": {"safety": "read-only", "schedulable": True, "enabledDefault": True, "defaultSchedule": "50 2 * * *", "defaultArgs": {}, "requires": [], "notes": "Suggerisce ODP senza scrivere."},
    "neuro_symbolic_check": {"safety": "report", "schedulable": True, "enabledDefault": True, "defaultSchedule": "20 3 * * 1", "defaultArgs": {}, "requires": ["llm"], "notes": "Scrive output/neuro_symbolic_report.md."},
    "ke_maturity": {"safety": "report", "schedulable": True, "enabledDefault": True, "defaultSchedule": "40 3 * * 1", "defaultArgs": {}, "requires": [], "notes": "Scrive output/ke_maturity_report.md."},
    "graph_analytics": {"safety": "read-only", "schedulable": True, "enabledDefault": True, "defaultSchedule": "0 2 * * 0", "defaultArgs": {}, "requires": [], "notes": "Analisi Louvain in sola lettura."},
    "docs_wiki_drift": {"safety": "wiki-write", "schedulable": True, "enabledDefault": False, "defaultSchedule": "0 7 * * 1", "defaultArgs": {"docs_dir": "docs", "wiki_dir": "projects/wikiforge/wiki"}, "requires": [], "notes": "Senza --check riscrive la proiezione OKF: richiede F6. Con --check diventa read-only.", "argSafety": [{"when": {"check": True}, "safety": "read-only"}]},
    "wiki_program_change_propose": {"safety": "report", "schedulable": True, "enabledDefault": True, "defaultSchedule": "30 7 * * 1", "defaultArgs": {}, "requires": [], "notes": "Accoda la proposta in output/program-changes/."},
    "wiki_program_change_apply": {"safety": "blocked", "schedulable": False, "enabledDefault": False, "defaultSchedule": "", "defaultArgs": {}, "requires": [], "notes": "Solo F6: richiede --reviewer e --confirm iniettati dal server."},
}

for _script_id, _automation in SCRIPT_AUTOMATION.items():
    if _script_id in SCRIPT_SCHEMAS:
        SCRIPT_SCHEMAS[_script_id]["automation"] = _automation


def check_and_handle_json_schema(script_id: str) -> None:
    """
    Check if `--json-schema` is present in `sys.argv`.
    If present, print the script's JSON schema to stdout and exit cleanly with 0.
    """
    if "--json-schema" in sys.argv:
        schema = SCRIPT_SCHEMAS.get(script_id, {
            "id": script_id,
            "displayName": script_id,
            "category": "General",
            "description": "Wiki-Forge CLI script",
            "parameters": []
        })
        print(json.dumps(schema, indent=2))
        sys.exit(0)
