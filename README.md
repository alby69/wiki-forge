# Wiki-Forge: conoscenza verificabile

[![CI — Full verify](https://github.com/alby69/wiki-forge/actions/workflows/ci.yml/badge.svg)](https://github.com/alby69/wiki-forge/actions/workflows/ci.yml)

**Tre passi, dall'inizio alla prima affermazione verificata:**

1. **Aggiungi fonte** — metti un documento in `raw/` e lancia `/compile`: il testo
   importato è sempre `trust: untrusted`, il file grezzo resta intatto finché le
   note prodotte non sono verificate su disco.
2. **Rivedi le affermazioni** — ogni affermazione nasce con un'ancora
   `[^src:ID#Lx-Ly]` calcolata dal codice sulla citazione letterale della fonte.
   In **Review Studio** apri il passo sorgente con un clic; una citazione
   inventata blocca lo stato `stable` (`needs_review` / `unsupported`).
3. **Controlla** — `npm run wf:check -- <cartella>` (oppure `wf check <cartella>`,
   installabile con `npm run install:wf-check`) verifica in sola lettura ancore
   valide, rotte o mancanti, fonti cambiate, conflitti e affermazioni senza
   prova, senza server, Docker, LLM o migrazione.

Niente RAG che risponde a memoria: la wiki Markdown in **Open Knowledge Format
(OKF v0.2)** ([`docs/standard/OKF_SPEC.md`](docs/standard/OKF_SPEC.md)) si
aggiorna incrementalmente e conserva la provenienza di ogni affermazione.

**Il ponte, non il sostituto:** NotebookLM + Obsidian restano ottimi per
esplorare e prendere appunti; Wiki-Forge è la fase successiva di
**cristallizzazione**, per ricercatori, tesi, compliance HR e knowledge engineer
che devono *dimostrare* da dove arriva ogni affermazione. Si compete sulla
**verificabilità** (ancore calcolate dal codice, drift delle fonti, gate
`stable`, provenance, air-gap), non sulla comodità. Dettagli e casi d'uso:
[Perché Wiki-Forge](docs/guida/VERIFICABILITA.md).

Approfondimenti: [guida operativa](docs/guida/GUIDA_OPERATIVA.md),
[architettura](docs/architettura/ARCHITECTURE.md),
[superficie core/opzionale/congelata](docs/architettura/SURFACE.md).

---

## 🚀 Avvio Rapido (Per tutti gli utenti)

Non serve installare Python o Node.js! Segui questi tre semplici passaggi:

1. **Installa Docker Desktop** (se non lo hai già): [Scarica qui](https://www.docker.com/products/docker-desktop)
2. **Scarica questo repository** come file ZIP ed estrailo.
3. **Fai doppio click** sul file di avvio nella cartella `bin/` corrispondente al tuo sistema operativo:
   - 🪟 Windows: `bin/Start_WikiForge.bat`
   - 🍎 macOS: `bin/Start_WikiForge.command` *(al primo avvio: clic destro → "Apri")*
   - 🐧 Linux: `bin/Start_WikiForge.sh` *(assicurati che sia eseguibile: `chmod +x bin/Start_WikiForge.sh`)*

L'applicazione si avvierà e il tuo browser si aprirà automaticamente su **http://localhost:5173**. Gli script di avvio ricostruiscono le immagini locali, attendono fino a 60 secondi che i servizi richiesti risultino in esecuzione e interrompono l'avvio se un servizio non parte; se la porta 5173 è già occupata, imposta `WIKIFORGE_UI_PORT` prima dell'avvio per usare una porta diversa.

### Anteprima

| Login | Workspace |
|---|---|
| ![Login](docs/riferimenti/screenshots/login.jpg) | ![Workspace](docs/riferimenti/screenshots/workspace.jpg) |

Le immagini sono generate dall'immagine container con il vault demo
(`docs/riferimenti/screenshots/`); le anteprime di Review Studio sono in
[`docs/riferimenti/mockups/`](docs/riferimenti/mockups/README.md).

---

## ✨ System Architecture & Key Enhancements (v4.1)

- **🚀 Health & Maturity API**: Unified `/api/v1/health` endpoint computing a 0-100 Health Score, L1-L4 Maturity Level, and prioritized "Next Best Actions". Generates `.wiki-forge/health/STATUS.md` and tracks metrics history in `.wiki-forge/health/metrics/history.jsonl`.
- **⚙️ Stateful Procedure Engine Core**: Executes TOML-based procedures (`config/procedures/*.toml`) with DAG dependency resolution, automated script execution, human review pauses, exit criteria validation, and state persistence in `.wiki-forge/procedures/state/<run_id>.json`. Legacy `.wikiforge/` data is handled only by the explicit migration tool.
- **🧠 Local Reasoning SLM (CPU-only)**: provider additivo basato su `llama-cpp-python` e GGUF Q4_K_M, inizializzato lazy solo quando `[llm.local].enabled = true`; `n_gpu_layers = 0`, streaming token per token con blocchi `<think>` collassabili in Review Studio e Chat. L'endpoint FastAPI `POST /api/v1/llm/reasoning/stream` emette SSE `{"token","is_thinking"}`; impostando `[agent.llm].provider = "local"` (o lasciando il provider vuoto con `[llm.local]` attivo) il provider locale sostituisce quelli cloud senza modificarli. Gli Admin possono caricare un GGUF dalla scheda **LLM & Agent** delle impostazioni: le API chunked base64 salvano il file in `models/`, ne registrano nome/dimensione/SHA256 in `.wiki-forge/llm/models.json` e attivano il provider locale senza riavvio.
- **🔒 Safe Vault & Changeset Review Manager**: Atomic file writes, soft-delete recovery to `.wiki-forge/trash/`, and staged Changeset JSON proposals (`.wiki-forge/changesets/`) ensuring Plan-Review-Apply safety (applied from the chat via `wiki-edit` blocks + **Applica modifica**).
- **🧐 Review Studio**: One modal with four horizontal tabs — **Verifica**, **Critica**, **Digest**, **Confronta versioni** — opened by right-clicking a note, with the **🧐 Revisione** editor button, or via `Ctrl+Alt+R/C/D/F`. Reuses the `/verify` path plus the deterministic quality-gate, digest and snapshot logic, keeps a local pre-write history in `.wiki-forge/snapshots/` (25 snapshots per note), and falls back deterministically when no LLM is configured for the critique tab.
- **🔎 Research Studio**: One modal with six horizontal tabs — **Consult**, **Ricerca**, **Backlink**, **Correlate**, **Traccia**, **Deep Research** — matching the six query commands `/consult`, `/search`, `/backlinks`, `/related`, `/trace`, `/deep-research`. Open it from the **🔎 Research** header button, the **🔎 Ricerca** editor button, the note context menu, `Ctrl+Alt+Q/S/B/L/T/H`, or by typing the command in chat. Search, backlinks, related and trace are deterministic (`/api/notes/research/*`); consult and deep research use the configured LLM and fall back to a deterministic response, with deep-research reports stored in `output/` and `wiki/synthesis/`.
- **📚 Study Studio**: One modal with seven horizontal tabs — **Guida**, **Quiz**, **Mindmap**, **Audio**, **Note**, **Promuovi**, **Tesi** — matching `/study-guide`, `/quiz`, `/mindmap`, `/audio-overview`, `/note`, `/promote-note`, `/thesis-chapter`. Open it from the **📚 Studio** header/editor buttons, the note context menu, or `Ctrl+Alt+G/K/M/A`. All tabs share deterministic builders (`src/backend/server/studyHelpers.ts`, `POST /api/notes/study/*`); artefacts go to `output/`, quick notes to `notes/quick-notes.md`, and thesis runs also refresh `output/thesis_compiled.md` for the PDF export.
- **🔄 Guided Wizards**: Guided onboarding, add-sources, and weekly-check scenarios (`/wizard`) with backend state in `.wiki-forge/procedures/wizard_state.json` and `localStorage` resume after a reload.
- **⚡ Live Sync & ETag Conflict Prevention**: Live Server-Sent Events (`/api/v1/sync/events`) for real-time file updates, plus SHA256 ETag `If-Match` validation on save to prevent write collisions.
- **📖 Context-Sensitive In-App Guide**: Press **F1** (or the **?** button in the toolbar) for the help panel; `/help [topic]` in chat shows the same content, served from `docs/help/*.md` (works offline).
- **🧩 API Contract Layer & Swagger Browser**: `ROUTES` in `src/shared/api/contracts.ts` generates the OpenAPI 3.1 spec for **123 HTTP routes**; browse it at **http://localhost:3001/api/docs** (or `:5173/api/docs`) with self-hosted Swagger UI, no CDN required. See [`docs/architettura/OPENAPI.md`](docs/architettura/OPENAPI.md).
- **🚌 Bus backend e API tipizzate**: il backend segue kernel/modules/ports: 20 moduli di dominio instradano **179 handler** su `MessageBus`, con risultati HTTP-neutrali e facciata `AgentServer` invariata. Il manifest pubblicato (`src/shared/api/generated/commandManifest.generated.ts`, [`docs/riferimenti/COMMAND_MANIFEST.md`](docs/riferimenti/COMMAND_MANIFEST.md)) è generato dai contratti di route e dalle definizioni MCP condivise ed è consumato da CLI, descrittori dei tool MCP e OpenAPI: **52 comandi slash catalogati / 53 con case dedicato**, **131 tool MCP**, **0 gap noti non bloccanti** e **zero gap `route-without-bus`**, verificati da `npm run manifest:check`. Il frontend usa la sola facciata `apiBus` e un client tipizzato generato da `ROUTES`; `ApiStorage` non ha più fallback a `FileStorage`, il grafo è mappato solo dal `WikiGraphDto` del backend e il fallback dei template canonici passa esplicitamente da `api:error`. Nessun componente chiama `fetch` o un altro componente per raggiungere le API, e nessun adapter importa un altro adapter. Vedi [`docs/architettura/OPENAPI.md`](docs/architettura/OPENAPI.md).
- **🔐 Produzione**: RBAC e auth sempre forzati, token richiesto salvo IdP o user store configurati, CORS allowlist, body limit, correlation id ed endpoint `/api/healthz`, `/api/readyz`, `/api/metrics`. Le sessioni sono persistite via `StateStore`, lo scheduler usa un lock a lease sullo stato (non più un lock PID), il relay dell'outbox delle approvazioni è attivo, il subscriber di audit registra `command:handled`/`command:failed`, `CommandContext.principal` è sempre impostato dal dispatch del bus, i subprocess usano un allowlist di variabili d'ambiente e `@opentelemetry/api` è dichiarato con fallback locale.
- **🚢 Deployment**: Render usa `Dockerfile.render` + `bin/render-start.sh`: un solo processo Node serve la SPA buildata e le API su `$PORT`, con health su `/api/healthz`, nessuna variabile `VITE_*` a runtime, nessun default `admin/admin`, `WIKIFORGE_STATE_DIR=/app/.wiki-forge/state` e utente non-root. Docker Compose mantiene il servizio Vite `ui` solo per lo sviluppo, insieme ad API e worker (`WIKIFORGE_EMBED_SCHEDULER=false`).

<!-- metrics:start -->
> Metriche generate da `scripts/gen_doc_metrics.py` a partire dal manifest generato; non modificare a mano.

| Metrica | Valore |
|---|---:|
| Route HTTP | 123 |
| Handler bus | 179 |
| Comandi slash catalogati | 52 |
| Comandi slash con case dedicato | 53 |
| Tool MCP | 131 |
| Gap noti | 0 |

<!-- metrics:end -->

---

## 🗺️ Mappa della Documentazione (Documentation Index)

> Percorso didattico completo: **[`docs/README.md`](docs/README.md)**.
> Piano dei miglioramenti: **[`ROADMAP.md`](ROADMAP.md)**.

### 📖 Per Utenti ed Operatori
- **[`docs/guida/GUIDA_OPERATIVA.md`](docs/guida/GUIDA_OPERATIVA.md)** — guida unica non tecnica: attività, flusso tipico e buone pratiche. *Punto di partenza consigliato.*
- **[`docs/guida/USER_GUIDE.md`](docs/guida/USER_GUIDE.md)** — Focus Mode: i tre passi **Carica / Compila / Chiedi** e personalizzazione UI.
- **[`docs/guida/TUTORIAL.md`](docs/guida/TUTORIAL.md)** — interfaccia Web UI, workflow in 5 fasi, comandi chat e troubleshooting.
- **[`docs/guida/THESIS_GUIDE.md`](docs/guida/THESIS_GUIDE.md)** — tesi magistrale come knowledge base dinamica e PDF finale.
- **[`docs/guida/STARTUP.md`](docs/guida/STARTUP.md)** — da una wiki esistente a un nuovo progetto.
- **Screenshot**: [`docs/riferimenti/screenshots/`](docs/riferimenti/screenshots/) contiene le schermate aggiornate dell'app (login e workspace); [`docs/riferimenti/mockups/`](docs/riferimenti/mockups/README.md) contiene il prototipo interattivo di Review Studio e le relative anteprime. La cartella `img/` conserva solo gli sfondi di login.
- **Research Studio**: le sei schede sono descritte in **[`docs/help/research-studio.md`](docs/help/research-studio.md)** e in [`docs/architettura/ARCHITECTURE.md`](docs/architettura/ARCHITECTURE.md) §3.4.
- **Study Studio**: le sette schede sono descritte in **[`docs/help/study-studio.md`](docs/help/study-studio.md)** e in [`docs/architettura/ARCHITECTURE.md`](docs/architettura/ARCHITECTURE.md) §3.4.

### ⚙️ Per Sviluppatori & Knowledge Engineers
- **[`docs/architettura/ARCHITECTURE.md`](docs/architettura/ARCHITECTURE.md)** — architettura v4.1: gateway Node, servizio Python, bus, studio, frontend e deployment.
- **[`docs/architettura/OPENAPI.md`](docs/architettura/OPENAPI.md)** — contratto API generato da TypeScript, Swagger self-hosted e manifest dei comandi.
- **[`docs/architettura/GRAPH_RAG.md`](docs/architettura/GRAPH_RAG.md)** — grafo semantico, export RDF/Cypher e pipeline stateful.
- **[`docs/architettura/EDITOR_MIGRATION.md`](docs/architettura/EDITOR_MIGRATION.md)** — editor ad adapter (CodeMirror/Milkdown-Crepe), frontmatter e wikilink.
- **[`docs/processi/KNOWLEDGE_ENGINEERING.md`](docs/processi/KNOWLEDGE_ENGINEERING.md)** — maturità L1-L4, KE Workbench, ontologie e procedure TOML.
- **[`docs/processi/PROCEDURES.md`](docs/processi/PROCEDURES.md)** — schema TOML, vincoli DAG e criteri di uscita.
- **[`docs/processi/MIGRATION.md`](docs/processi/MIGRATION.md)** — flusso Plan-Review-Apply per modifiche AI.
- **[`docs/standard/OKF_SPEC.md`](docs/standard/OKF_SPEC.md)** — specifica Open Knowledge Format v0.2.
- **[`docs/standard/SELF_WIKI.md`](docs/standard/SELF_WIKI.md)** — `docs/` proiettato nella wiki OKF di `wikiforge`.
- **[`docs/processi/AGENT.md`](docs/processi/AGENT.md)** — operating manual v3.0 per agenti LLM (`AGENT.md` in root è un symlink).

---

## 💬 Agent Slash Commands Reference

The canonical catalog lives in [`docs/riferimenti/SLASH_COMMANDS_REFERENCE.md`](docs/riferimenti/SLASH_COMMANDS_REFERENCE.md). It is the single human-readable source used by the tutorial, the in-app help and the agent manual; the chat **⚡ Comandi** panel is generated from `skills/*/SKILL.md`.

> In the app, press **F1** (or the **?** button) for the context-sensitive in-app guide; `/help [topic]` in chat returns the same content.

---

## 🧐 Review Studio (Web UI)

A single review console for the active note, built from four horizontal tabs:

| Tab | What it does | Backend |
|---|---|---|
| **Verifica** | Quality gate (links, OKF frontmatter, tags, sources, `stale_after`), verification history and the human-review form (`reviewer`, `stable`, comment). | `GET /api/notes/review/meta`, `POST /api/notes/review/verify` |
| **Critica** | Adversarial critique with depth (`fast`/`standard`/`deep`), focus areas and structured findings; deterministic fallback when no LLM provider is configured. | `POST /api/notes/review/critique` |
| **Digest** | Last N days of `wiki/log.md` grouped by day, plus freshness/link-health stats, next actions and a Markdown export. | `GET /api/notes/review/digest` |
| **Confronta versioni** | Unified line-by-line diff against a local pre-write snapshot (both line-number columns), with one-click restore. | `GET /api/notes/review/snapshots`, `GET /api/notes/review/diff`, `POST /api/notes/review/restore` |

**How to open it**
- Right-click a note in the left file tree → **Verifica umana / Revisione critica / Digest attività / Confronta versioni**.
- Click **🧐 Revisione** in the editor header.
- Keyboard: `Ctrl+Alt+R` (Verifica), `Ctrl+Alt+C` (Critica), `Ctrl+Alt+D` (Digest), `Ctrl+Alt+F` (Confronta versioni).

The review history is local and independent of git: before each save/verify/restore the previous content is stored in `.wiki-forge/snapshots/<note-path>/<timestamp>.md` with a `.json` sidecar (reason and timestamp). The latest **25** snapshots per note are kept; the folder is gitignored. The chat `/verify` (alias `/human-review`) command shares the exact same code path; `/digest`, `/adversarial-review` and `/diff` remain available as agent commands, while their Review Studio tabs are deterministic.

Design preview and screenshots: **[`docs/riferimenti/mockups/`](docs/riferimenti/mockups/README.md)**.

---

## 📚 Study Studio (Web UI)

A single study console for the knowledge base, built from seven horizontal tabs:

| Tab | Command | Output |
|---|---|---|
| **Guida** | `/study-guide [topic]` | `output/study-guide-<slug>.md` — summary, per-note sections, glossary, self-assessment questions. |
| **Quiz** | `/quiz [topic] [n]` | `output/quiz-<slug>.md` — exactly 1–25 multiple-choice questions with answers and explanations. |
| **Mindmap** | `/mindmap [note]` | `output/mindmap-<slug>.md` — heading tree plus the JSON payload for the graph. |
| **Audio** | `/audio-overview [topic]` | `output/audio-script-<slug>.md` — Host A / Host B podcast script (TTS off by default). |
| **Note** | `/note <text>` | `notes/quick-notes.md` — scratchpad entry, excluded from `wiki/index.md`. |
| **Promuovi** | `/promote-note <id> [folder]` | `wiki/<folder>/<slug>.md` — article created from the selected entry, indexes updated. |
| **Tesi** | `/thesis-chapter [topic]` | `output/thesis-<slug>.md` plus the canonical `output/thesis_compiled.md`. |

**How to open it**
- Click **📚 Studio** in the top bar or in the editor header.
- Right-click a note → **Study Studio** (guide, quiz, mindmap, audio).
- Keyboard: `Ctrl+Alt+G` (Guida), `Ctrl+Alt+K` (Quiz), `Ctrl+Alt+M` (Mindmap), `Ctrl+Alt+A` (Audio).
- Chat commands use the same deterministic generators (`POST /api/notes/study/*`); no LLM is required.

---

## 🛠️ Struttura del Repository

```
.
├── config/
│   ├── config.toml           # Configurazione principale
│   ├── projects.json         # Registro dei progetti
│   ├── scenarios.toml        # Preset di scenario
│   ├── procedures/           # Procedure TOML guidate (ke.*.toml e user.*.toml)
│   └── models/               # Modelli GGUF locali (non versionati)
├── .wiki-forge/              # Root unica dello stato runtime e degli artefatti Python
│   ├── state/                # Sessioni, lock e cursori outbox del runtime Node
│   ├── health/               # STATUS.md e storico metriche del servizio Python
│   ├── procedures/           # Stato run e wizard del motore Python
│   ├── program-change-snapshots/ # Copie di sicurezza prima delle modifiche approvate
│   ├── changesets/           # Proposte di modifica staged da revisionare
│   ├── snapshots/            # Storico pre-scrittura delle note (Review Studio)
│   ├── backups/              # Backup e marker della migrazione da `.wikiforge/`
│   └── trash/                # Cestino soft-delete con timestamp
├── bin/
│   ├── wf.ts                 # CLI HTTP-only (`npm run wf`); `wf mcp` avvia l'adapter
│   ├── mcp.ts                # Adapter MCP Node (`npm run mcp`)
│   ├── worker.ts             # Worker scheduler con lock a lease
│   └── render-start.sh       # Avvio produzione su $PORT
├── src/
│   ├── frontend/             # Web UI Client (TypeScript, Vite)
│   ├── shared/api/generated/
│   │   └── commandManifest.generated.ts # Manifest generato (CLI/MCP/OpenAPI)
│   └── backend/
│       ├── app/              # Kernel, moduli di dominio e porte
│       ├── server/
│       │   ├── httpServer.ts # Gateway HTTP/SSE e SPA in produzione
│       │   ├── mcp_server.py # Solo shim di compatibilità (adapter reale: Node)
│       │   ├── bus/, modules/, state/, observability/
│       │   └── generated/    # Registry script generato
│       └── wikiforge/        # Core Python, API FastAPI e semantica
└── wiki/                     # Knowledge Base viva ed interconnessa
```

I vault che usano ancora `.wikiforge/` devono essere migrati con `scripts/migrate_state_roots.py`;
le scritture vanno solo in `.wiki-forge/`, con lo stato Node in
`.wiki-forge/state/`. Per migrare:
`python3 scripts/migrate_state_roots.py --status`, poi `--apply`; `--rollback`
ripristina i file dal backup creato durante la migrazione.

### Stato dei componenti

| Componente | Stato | Note |
|---|---|---|
| Web UI, gateway Node, servizio Python, CLI e MCP | **Stabile** | Percorso supportato e coperto da `npm run verify`. |
| `src-tauri/` | **Sperimentale** | Scaffold Tauri v2 non collegato a build o release; versione e icone da allineare. |
| `extension/` | **Sperimentale** | Prototipo MV3 di web clipper, non pubblicato né verificato in CI; l'ingestione supportata è `clip2md.py`. |

La decisione finale su questi due componenti è tracciata nella fase corrispondente della [ROADMAP](ROADMAP.md): restano **sperimentali** e non fanno parte della release web verificata.

---

## 📦 Distribuzione e comunità

### Immagini container

Le GitHub Release sono generate da `semantic-release` (oggi `v1.0.0`, `v1.1.0`,
`v1.1.0`, `v1.1.1`, `v1.1.2`); il workflow di release pubblica su GHCR le quattro immagini con tag
`latest` e, per ogni nuova release, con il tag di versione firmato:

| Servizio | Immagine |
|---|---|
| Web UI + gateway | `ghcr.io/alby69/wiki-forge-ui:latest` |
| API Node | `ghcr.io/alby69/wiki-forge-api:latest` |
| Knowledge graph Python | `ghcr.io/alby69/wiki-forge-kg-api:latest` |
| Worker schedulato | `ghcr.io/alby69/wiki-forge-worker:latest` |

`docker-compose.prod.yml` usa le immagini pubblicate per default e le ricostruisce
in locale se il pull non è disponibile. Variabili utili: `GHCR_OWNER` (default
`alby69`), `WF_VERSION` (default `latest`), `WF_PORT` (default `3101`),
`WF_ADMIN_USERNAME` e `WF_ADMIN_PASSWORD`.

```bash
# demo locale: admin / wiki-forge-demo
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up
docker run --rm -p 3101:3101 \
  -e WIKIFORGE_ADMIN_USERNAME=admin \
  -e WIKIFORGE_ADMIN_PASSWORD=wiki-forge-demo \
  ghcr.io/alby69/wiki-forge-ui:latest
```

L'immagine contiene il vault demo in `/app/projects` e la configurazione in
`/app/config`, quindi parte anche senza volumi. Apri <http://localhost:3101> e
accedi con le credenziali passate (mai usare la password demo su una rete
esposta).

Le quattro immagini sono firmate con **cosign keyless OIDC**. Verifica il tag
che stai eseguendo (sostituisci `latest` con il tag `vX.Y.Z` della release):

```bash
cosign verify ghcr.io/alby69/wiki-forge-ui:latest \
  --certificate-identity-regexp='.*' \
  --certificate-oidc-issuer=https://token.actions.githubusercontent.com
```

### Release e contributi

- Il versionamento è **semantico e automatico** (`semantic-release`): commit
  Conventional Commits, changelog in [`docs/riferimenti/CHANGELOG.md`](docs/riferimenti/CHANGELOG.md),
  tag `vX.Y.Z`, GitHub Release e immagini firmate.
- [`CONTRIBUTING.md`](CONTRIBUTING.md) descrive setup, gate `npm run verify`,
  convenzioni di commit e flusso PR.
- [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) adotta il Contributor Covenant 2.1.
- La citazione accademica usa [`CITATION.cff`](CITATION.cff); la licenza è MIT
  ([`LICENSE`](LICENSE)).
- La guida rapida è in [`docs/guida/TRY_IN_5_MINUTES.md`](docs/guida/TRY_IN_5_MINUTES.md)
  (italiano e inglese); la versione inglese del README è [`README.en.md`](README.en.md).

---

## 📄 Licenza & Requisiti

- **Licenza**: MIT
- **Requisiti**: Node.js >= 20.0.0, Python >= 3.11, Docker Desktop (opzionale).
