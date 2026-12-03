---
id: try-in-5-minutes
title: Prova in 5 minuti / Try in 5 minutes
order: 1
group: 🚀 Avvio
mode: both
keywords: [quickstart, 5 minuti, prova, docker, installazione]
---

## Italiano — Prova in 5 minuti

1. **Prerequisiti**: Node 22, Python 3.12, Pandoc. (Opzionale `xelatex` per PDF tesi.)
2. `npm install`
3. `npm run verify` — gate completo (docs sync, contratto Node↔Python, typecheck, build, test TS, Python, E2E, coverage). Se verde, sei a posto.
4. `npm run dev` — apri la UI.
5. Crea una nota `wiki/la-mia-nota.md` con frontmatter `status: draft` → salva. Cerca (`/consult`, `/search`). Esporta PDF/DOCX/sito statico.

### Container
```bash
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up
```
`docker-compose.prod.yml` usa immagini GHCR pubblicate (`WF_VERSION`, `GHCR_OWNER`) o build locale.
Il demo locale parte con `admin` / `wiki-forge-demo`; sovrascrivi `WF_ADMIN_USERNAME` e
`WF_ADMIN_PASSWORD` prima di esporre il servizio. Per il solo frontend:

```bash
docker run --rm -p 3101:3101 \
  -e WIKIFORGE_ADMIN_USERNAME=admin \
  -e WIKIFORGE_ADMIN_PASSWORD=wiki-forge-demo \
  ghcr.io/alby69/wiki-forge-ui:v4.2.0
```

Apri <http://localhost:3101>: l'immagine include già il vault demo e la configurazione.

## English — Try in 5 minutes

1. **Prerequisites**: Node 22, Python 3.12, Pandoc. (Optional `xelatex` for thesis PDF.)
2. `npm install`
3. `npm run verify`
4. `npm run dev`
5. Create `wiki/my-note.md`, save, search, export PDF/DOCX/static site.

### Containers
```bash
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up
```

The local demo boots with `admin` / `wiki-forge-demo`; override
`WF_ADMIN_USERNAME` / `WF_ADMIN_PASSWORD` before exposing it. A standalone run:

```bash
docker run --rm -p 3101:3101 \
  -e WIKIFORGE_ADMIN_USERNAME=admin \
  -e WIKIFORGE_ADMIN_PASSWORD=wiki-forge-demo \
  ghcr.io/alby69/wiki-forge-ui:v4.2.0
```

Open <http://localhost:3101>; the image already contains the demo vault and
configuration.

**`src-tauri/` and `extension/` are experimental**, not part of the verified web release.
