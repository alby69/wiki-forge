# Wiki-Forge

> English quick guide. The full documentation is in Italian under `docs/`. The canonical project README is `README.md`.

Wiki-Forge is a **local-first, Obsidian-compatible** wiki and knowledge-engineering platform: Markdown notes, hybrid retrieval, citations, thesis/PDF/DOCX export, domain packs, and an accessible web UI — **no cloud required**.

## Try it in 5 minutes

See **`docs/guida/TRY_IN_5_MINUTES.md`** (and `docs/guida/PROVA_IN_5_MINUTI.md` in Italian).

```bash
# Option A: local Node + Python
npm install
npm run verify          # full gate: docs, contract, tests, E2E, coverage
npm run dev             # web UI

# Option B: containers (production-style)
docker compose -f docker-compose.prod.yml build
docker compose -f docker-compose.prod.yml up
```

Requirements: **Node 22**, **Python 3.12**, **Pandoc** (PDF/DOCX/ingest), and a PDF engine (`xelatex`) for PDF thesis. No Python `python-docx`/`citeproc` package is required for citations (Pandoc citeproc).

## Install / cite

- `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `docs/riferimenti/CHANGELOG.md`.
- Cite with `CITATION.cff`.

## Distribution

- Published container images (when released): `ghcr.io/<owner>/wiki-forge-ui`, `ghcr.io/<owner>/wiki-forge`. `docker-compose.prod.yml` provided.
- **`src-tauri/` and `extension/` are EXPERIMENTAL**: present in-tree but **not** part of the verified web release; not signed in `npm run verify`. See `README.md`.
