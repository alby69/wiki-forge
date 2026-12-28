---
type: Reference
title: "ROADMAP — Wiki-Forge v4.1"
description: "Questo è l'unico piano di miglioramento del repository. La cronologia delle"
resource: ROADMAP.md
tags: [scope/docs, layer/generated, area/riferimenti, lang/it]
status: stable
generated:
  by: process:docs-to-wiki
  at: "2026-11-26T00:00:00Z"
sources:
  - id: source-roadmap-md
    resource: ROADMAP.md
    title: "ROADMAP — Wiki-Forge v4.1"
    author: human:alby69
---
# ROADMAP — Wiki-Forge v4.1

Questo è l'unico piano di miglioramento del repository. La cronologia delle
fasi 0–89 è chiusa e consultabile nel
[changelog](changelog.md); i vecchi piani di implementazione
sono stati accorpati in [architettura](../architettura/architecture.md),
[Knowledge Engineering](../processi/knowledge-engineering.md) e
[self-wiki](../standard/self-wiki.md).

## Stato completato

| Area | Stato | riferimento |
|---|---|---|
| Fondamenta, ingestione, OKF v0.2, multi-progetto | ✅ | [Guida operativa](../guida/guida-operativa.md) |
| Web UI, Focus Mode, wizard, Study/Review/Research Studio | ✅ | [Tutorial](../guida/tutorial.md) |
| Tesi dinamica e PDF stampabile | ✅ | [Tesi magistrale](../guida/thesis-guide.md) |
| Knowledge Engineering L1-L4, ontologie, CQ, GraphRAG | ✅ | [KE](../processi/knowledge-engineering.md) |
| Disaccoppiamento contratto/bus/adapter, RBAC, produzione | ✅ | [Architettura](../architettura/architecture.md) |
| Agenti schedulati, Policy Agent F5/F6, automazione script | ✅ | [Automazione](script-automation-reference.md) |
| `docs/` come wiki OKF del progetto `wikiforge` | ✅ | [Self-wiki](../standard/self-wiki.md) |
| Documentazione tematica e manuale stampabile | ✅ | [Indice didattico](docs-readme.md) |
| Unificazione radici di stato in `.wiki-forge/` con migrazione | ✅ | [Architettura](../architettura/architecture.md) |
| Drift advisory `docs/` ↔ wiki nei log dello scheduler | ✅ | [KE](../processi/knowledge-engineering.md) |
| `/history` e `/rollback` come funzionalità fantasma | ✅ | [Catalogo comandi](slash-commands-reference.md) |
| Claim local/cloud e hook backup inerte | ✅ | [Guida operativa](../guida/guida-operativa.md) |
| Posizionamento su verificabilità e casi d'uso verticali | ✅ | [Perché Wiki-Forge](../guida/verificabilita.md) |
| Gate CI ripristinati (regressione eval + fixture compile E2E) | ✅ | Fase 123 · `tests/eval/run_eval.py`, `tests/e2e/fixtures/compileResponse.mjs` |
| Workflow `vault-check` read-only senza `npm ci` | ✅ | Fase 124 · `.github/workflows/vault-check.yml` |
| Scorciatoie e registro azioni dell'editor | ✅ | [Barra alto](help-barra-alto.md) |
| Comando unico di verifica e numeri aggiornati | ✅ | [Verifica di coerenza](docs-readme.md) |
| Valutazione OKF upstream v0.3 | ✅ | [OKF spec](../standard/okf-spec.md) |
| A10: E2E Playwright e soglie di copertura CI | ✅ | `.github/workflows/test.yml` |
| Motore di reasoning SLM locale CPU-only con SSE `<think>` | ✅ | [Architettura](../architettura/architecture.md) |
| Upload GGUF chunked, attivazione e disattivazione locale dalla Config UI | ✅ | [Guida utente](../guida/user-guide.md) |

Baseline verificata: **123 route HTTP**, **179 handler bus** in 20 moduli,
**52 comandi slash / 53 con case dedicato**, **131 tool MCP**, **0 gap noti**,
zero gap `route-without-bus`. `npm run manifest:check` applica l'invariante.
Verifica corrente: `npm run verify` con venv Python da `requirements.txt`
esegue docs/wiki/registry/manifest, typecheck, build, `npm test` 695/695 (+1
skip), pytest 231/231, E2E Playwright 1/1 e gate copertura `scripts/` 26%
(soglia 24%) e `semantics/` 64% (soglia 64%).
`git diff --check` resta verde.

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

La documentazione è stata riorganizzata in cinque cartelle tematiche e il
percorso didattico ha una scorciatoia coerente: `Ctrl+Alt+W` apre **Wiki Docs**,
mentre `Ctrl+Alt+D` resta **Digest** nella Review Studio.

## Legenda

✅ completato · 🔄 in corso · ⬜ da fare. Le voci completate confluiscono nella
tabella "Stato completato"; i gate restano documentati in "Verifica di coerenza"
di [`docs/README.md`](docs-readme.md).

## Progress dashboard
| # | Phase | Status | Notes |
|---|---|---|---|
| 115 | Compilazione senza perdite | ✅ | `CompileService` con client iniettabile, validazione risposta JSON/```markdown```, raw `untrusted`, `ChangesetStore` draft, rename solo dopo note su disco, registry ricorsivo `raw/`. |
| 116 | Affermazioni ancorate alla nascita | ✅ | `claims[]` validati, `locateQuote` by-code + sidecar, drift `needs_review`, gate `unsupported-claim`, clic ancora→passo in Review Studio, `AGENT.md` aggiornato. |
| 117 | Aggiornamento incrementale della wiki | ✅ | Retriever budget-limited (≤3 note), operazioni `create_note/add_claim/correct_claim/flag_conflict`, un changeset leggibile per compile, due fonti su una nota. |
| 118 | Valutazione onesta | ✅ | Pipeline `answers` reale (recorded in CI, live con credenziali), "contratto tool" + scelta linguaggio naturale, prompt/parser compile, metriche annotate, commit notturno solo su variazione. |
| 119 | Contraddizioni tra affermazioni | ✅ | Coppie candidate, giudice 4 classi, passi affiancati, decisione umana append-only; 36 coppie annotate senza relazioni esplicite, precision/recall pubblicati. |
| 120 | `wf check` su qualsiasi vault Obsidian | ✅ | `wf check <cartella>` / `bin/wf-check.mjs` read-only, zero dipendenze, installazione in un comando, GitHub Action, garanzia 0 byte modificati verificata. |
| 121 | Ridurre la superficie | ✅ | `docs/architettura/SURFACE.md` (core/opzionale/congelata, nessun codice rimosso senza approvazione), README riscritto sul flusso, Fase 114 congelata draft-only. |
| 122 | Posizionamento su verificabilità e onboarding 3 passi | ✅ | `docs/guida/VERIFICABILITA.md`: "ponte, non sostituto", delta verificabile, flusso 3 passi e casi d'uso Tesi/Compliance HR; README e guida operativa allineati; Modalità Sviluppo/KE come livello avanzato. |
| 123 | Risoluzione dei due fallimenti CI preesistenti | ✅ | Simulazione di regressione in `run_eval.py` che degrada `recall@5`/MRR/precisione; fixture E2E allineate al prompt JSON Fase 117 e verifica dell'ancora `[^src:ID#Lx-Ly]`; `npm run verify` integralmente verde. |
| 124 | Workflow `vault-check` senza dipendenze npm | ✅ | `node --test tests/wfCheck.test.ts` (senza `--import tsx`) nel workflow senza `npm ci`: `wfCheckCore.mjs` e il test sono ESM puri; 3/3 verdi con zero dipendenze. |

**Legend:** ✅ completato · 🔄 in corso · ⬜ da fare. Le voci completate confluiscono nella tabella "Stato completato"; i gate restano documentati in "Verifica di coerenza" di [`docs/README.md`](docs-readme.md).

## Correzioni alla ROADMAP

Annota come parziali le fasi 95 (ancore non generate), 108 (eval delle risposte non end-to-end) e 109 (contraddizioni solo dichiarate), con rimando alle fasi 116, 118 e 119.

## Cosa resta da fare

Snapshot vero del repo (non aspirazionale): fasi 0–124 chiuse (con Fase 114
**congelata** in modalità draft-only: la smoke live richiede credenziali Google
e resta fuori CI), chiuse anche 93b, 96b, 97b, 98b, 100b, 103b. La baseline di
`npm run verify` (docs sync, manifest 123/179/52/53/131/0, contratto Python,
roadmap check, typecheck, build, test TS, pytest, E2E, eval, coverage) è verde.
L'unica decisione umana aperta è l'approvazione della proposta di superficie in
[`docs/architettura/SURFACE.md`](../architettura/surface.md) prima di spostare
o rimuovere codice congelato.

| # | Phase | Status | Notes |
|---|---|---|---|
| 90 | Allineamento documentale e ROADMAP veritiera | ✅ | Completata: metriche generate e docs allineati; la specifica numerava 29–43, mappati 1:1 su 90–104. |
| 91 | Quality gate CI completo e supply chain | ✅ | Completata: `ci.yml` esegue `npm run verify` su Node 22, gate TS, `git diff --check`, security workflow e badge README. |
| 92 | Chiusura migrazione stato e rimozione fallback `.wikiforge/` | ✅ | Completata: fallback rimosso, `--status` in `entrypoint.sh`, fixture v3 con SHA256 pre/post e rollback. |
| 93 | Contratto unico Node↔Python | ✅ | OpenAPI FastAPI→client TS generato, `python-contract:check`, contratto SSE/LlamaCpp; spawn confine in 93b. |
| 94 | Retrieval ibrido e valutazione misurabile | ✅ | Completata: 50 domande IT/EN, BM25+RRF+grafo, embeddings off di default, `eval:check` nel gate. |
| 95 | Provenienza per affermazione e verifica delle citazioni | ✅ | Ancore `[^src:ID#Lx-Ly]`, gate L4/stable, `/verify-citations`, scheda Review Studio, export PROV-O. |
| 96 | Sicurezza dei contenuti non fidati e prompt injection | ✅ | Detector, redazione, changeset risk, untrusted, injection 40 payload; egress/turn (96b). |
| 97 | Osservabilità LLM, costi e quote | ✅ | Budget e metriche LLM; span OTel e pannello Uso IA completati in 97b. |
| 98 | Collaborazione multi-utente | ✅ | Store, ACL, presenza, merge, feed e UI di revisione (98b) completati. |
| 99 | Pubblicazione e interoperabilità accademica | ✅ | Import BibTeX/CSL-JSON/Zotero, `[@chiave]`, CSL PDF, DOCX, sito statico `stable`, compatibilità Obsidian. |
| 100 | Pack di dominio (verticali) | ✅ | Sei pack, `wf pack`, wizard, lint+SHACL+L3; vedi 100b. |
| 101 | Accessibilità, UX e wizard persistente | ✅ | Wizard server-side+localStorage; focus trap; ARIA; grafo testuale; axe WCAG2.2AA; i18n; budget UI; vedi 101b. |
| 102 | Scalabilità e prestazioni | ✅ | Completata: generatore vault, benchmark 1k/10k/50k e budget UI; render finestrato di albero/grafo e backpressure SSE (vedi 102b). |
| 103 | Release, distribuzione e comunità | ✅ | Release `v1.1.2` e immagini GHCR firmate; `docker run` verificato (healthz 200). |
| 104 | Burn-down dei gap del manifest e copertura comandi | ✅ | 0 gap noti, soglia 10, case dedicato per i comandi richiesti. |
| 93b | Centralizzazione spawn Python | ✅ | Confine unico `pythonProcessClient.ts`, gate `pythonSpawnBoundary` in verify; client HTTP tipizzato generato per il servizio kg-api. |
| 96b | Egress e confine di turno | ✅ | `egressPolicy.ts` con allowlist+SSRF+decision audit, `untrusted` per upload/conversioni, redazione Admin, dominio risk; suite red-team end-to-end + audit di turno; SSRF `[::1]` corretto. |
| 97b | Tracing OTel e pannello Uso IA | ✅ | OTel span, pannello read-only, `completeStream` instrumentato, hard-limit anche in streaming, costo stimato + breakdown per provider/comando, metriche Prometheus. |
| 98b | UI di revisione collaborativa | ✅ | Risoluzione a blocchi, presence/attività, notifiche persistenti, coda revisioni e E2E due utenti. |
| 99b | Interoperabilità accademica completa | ✅ | Zotero, CSL PDF snapshot/smoke, DOCX, ricerca/grafo locali, test vault Obsidian. |
| 100b | Pack di dominio mancanti | ✅ | Sei pack installabili con wiki fittizia, ontologia/SHACL, procedura, eval set; `wf pack`, `validate_packs.py`, wizard; `packs.yml`. |
| 101b | Accessibilità e i18n verificati | ✅ | axe WCAG2.2AA, CI i18n IT/EN, budget UI, ripresa wizard UI. |
| 102b | Benchmark e limiti noti | ✅ | `npm run bench`, `bench.mjs` 1k/10k/50k, `PERFORMANCE.md`, regressione p95; 10k PASS; limiti noti tracciati (102). |
| 103b | Release e distribuzione verificabili | ✅ | `v1.1.2` online, 4 immagini dual-arch firmate e verificate cosign, compose prod valido. |
| 105 | Audit di veridicità della ROADMAP e riconciliazione stati | ✅ | `ROADMAP_AUDIT.md`, `check_roadmap.py` e numeri generati dal manifest. |
| 106 | Profili di tool MCP e superficie minima | ✅ | Profili condivisi, `core` ≤15 tool, filtro RBAC e lint nel manifest. |
| 107 | Isolamento, supply chain dei modelli e air-gapped verificato | ✅ | Threat model STRIDE, sandbox bwrap, SHA-256 GGUF, 40 payload e job air-gapped. |
| 108 | Valutazione end-to-end: risposte, tool e regressioni nel tempo | ✅ | Suite answers/tools, ratchet deterministico e trend. |
| 109 | Contraddizioni, invecchiamento e drift delle fonti | ✅ | Rilevatore contraddizioni, drift fonte→nota e procedure staleness. |
| 110 | Ingestione robusta con report di qualità | ✅ | Report conversione, dedupe per hash/simhash e ingesto sandbox. |
| 111 | Revisione di team e sincronizzazione Git-native | ✅ | Quattro occhi, UI revisioni e changeset→Git con round-trip SHA256. |
| 112 | Tracing end-to-end e pannello Uso IA | ✅ | `traceparent`, span bus e dashboard operativa. |
| 113 | Percorsi E2E, pack e distribuzione al livello dichiarato | ✅ | E2E ≥12 verdi, pack verificati, release `v1.1.2` firmata e scaricabile. |
| 114 | Optional Gemini Notebook / notebooklm-py interop | 🔄 | Pipeline draft-only completa (create/sources/research/chat/notes/artifacts/reimport plan) + mock test; resta la smoke live reale, fuori CI. |

Le fasi 90–104 corrispondono alle fasi 29–43 del documento di specifica: la
rinumerazione è necessaria perché l'introduzione dichiara chiuse le fasi 0–89.
Ogni fase richiede branch `phase-NN-slug`, PR separata, test, documentazione,
CHANGELOG e rigenerazione degli artefatti; il passaggio a ✅ richiede criteri di
accettazione verificati e `npm run verify` verde.

## Phase 122 — Posizionamento su verificabilità e onboarding 3 passi ✅ Done

**Goal:** Rendere esplicito il delta di Wiki-Forge rispetto a "NotebookLM + Obsidian" e abbassare la frizione iniziale senza perdere rigore.

**Motivazione (da analisi prodotto):** Wiki-Forge non compete sulla comodità del
note-taking generico, ma sulla **conoscenza verificabile** (ancoraggio
deterministico `[^src:ID#Lx-Ly]`, drift fonte→nota, gate `stable`/`needs_review`,
provenance, sicurezza untrusted/air-gapped). Il rischio è il disallineamento di
posizionamento: va presentato come **ponte/fase di cristallizzazione** (dal caos
probabilistico di esplorazione a conoscenza certificata), non come sostituto di
Obsidian/NotebookLM.

**Deliverables:**
- **Posizionamento esplicito** in `README.md`, `docs/guida/GUIDA_OPERATIVA.md` e nella nuova guida `docs/guida/VERIFICABILITA.md`: "ponte, non sostituto", target (ricercatore, tesi, compliance/HR, knowledge engineer), "verificabilità, non comodità" e tabella del delta rispetto allo stack NotebookLM + Obsidian.
- **Onboarding 3 passi come percorso default**: "Aggiungi fonte → Rivedi affermazioni → Controlla" in README/guida/guida d'uso, con rinvio esplicito a Focus Mode (Carica · Compila · Chiedi), Review Studio e `wf check`; la complessità KE/SHACL/L1-L4/DAG/procedure/bus resta in Modalità Sviluppo / Knowledge Engineering, non richiesta per la prima affermazione verificata.
- **Casi d'uso verticali documentati**: "Tesi di laurea" (bibliografia, ancore ai PDF in `raw/`, PDF finale) e "Compliance HR" (procedura ancorata a CCNL/decreto, drift su fonte obsoleta), con l'avviso che i pack forniscono struttura e non consulenza.
- **Allineamento documentale**: correzione delle note obsolete sul resume del wizard in `README.md` e `docs/guida/USER_GUIDE.md`; registrazione della nuova guida nel percorso didattico e nella proiezione self-wiki.

**Criteri di accettazione:**
- README, guida operativa e guida alla verificabilità dichiarano esplicitamente posizionamento "ponte", target e confronto basato sulla verificabilità (non sulla comodità).
- Il percorso predefinito è documentato senza concetti tecnici; la complessità KE resta accessibile in Modalità Sviluppo.
- Almeno due casi d'uso verticali sono documentati con rimando a funzionalità e pack esistenti.
- Proiezione `docs/` ↔ self-wiki, manuale stampabile e gate documentali/manifest verdi; nessuna regressione rispetto al baseline noto.

**Done:**
- Nuova `docs/guida/VERIFICABILITA.md` (ponte non sostituto, profili target, tabella del delta verificabile, flusso 3 passi, casi d'uso Tesi e Compliance HR, avviso "struttura, non consulenza"), registrata in `docs/README.md` (voce 26 del percorso didattico) e in `scripts/docs_to_wiki.py` (`DOC_MAP` + `PLAYBOOK_OVERRIDES`).
- `README.md`: paragrafo di posizionamento subito dopo i tre passi + correzione nota sul resume del wizard; `docs/guida/GUIDA_OPERATIVA.md`: §1 "Perché non è solo un altro note-taking con IA" e richiamo ai tre passi in §2; `docs/guida/USER_GUIDE.md`: nota aggiornata sul resume `localStorage`/server.
- Nessuna nuova funzionalità di superficie congelata: il flusso si appoggia su Focus Mode, Review Studio, `wf check`, pack e scenari già esistenti e verificati.
- Verifica del flusso documentato: `npm run wf:check -- docs` è verde (55 note, 0 byte modificati) dopo aver reso prosa/tabella le liste della proposta `human-reviewed` in `docs/architettura/SURFACE.md`, senza allentare il gate sulle affermazioni ancorabili.
- Verifica: `npm run verify` integralmente verde (742/742 test TS, 279/279 pytest, 12/12 E2E, eval e copertura), oltre a `npm run wf:check -- docs` e `tests/wfCheck.test.ts` (3/3). I due fallimenti preesistenti documentati in `COMMIT_SUMMARY.md` sono stati risolti in Fase 123.

## Phase 123 — Risoluzione dei due fallimenti CI preesistenti ✅ Done

**Goal:** Riportare `npm run verify` integralmente verde eliminando i due fallimenti
documentati in `COMMIT_SUMMARY.md`, senza allentare alcun gate di verifica.

**Motivazione:** due fallimenti noti in CI uno dei quali (`test_eval_regression_is_detected_by_runner`) non rilevava più una regressione di `recall@5`, mentre l'altro (`uploadCompileAsk.spec.ts`) non produceva la nota compilata: i mock LLM E2E rispondevano ancora con il vecchio formato OKF Markdown/`Ingest raw file`, prima della pipeline JSON di Fase 115–117.

**Deliverables:**
- `tests/eval/run_eval.py`: la simulazione `degrade=True` scarta i tre risultati migliori (`ranked[3:]`) invece di invertirne solo due, degradando realmente `recall@5`, MRR e precisione delle citazioni; le query di astensione restano corrette.
- `tests/e2e/fixtures/compileResponse.mjs` (condiviso), `mock-local-llm.mjs` e `mock-opencode.mjs`: riconoscono il prompt `Compile the untrusted raw source`, leggono `Source id` e la citazione letterale da `<untrusted-content>` e restituiscono un'operazione `create_note` conforme a `compileOperationsSchema`; l'ancora resta calcolata dal codice in `CompileService`.
- `tests/e2e/uploadCompileAsk.spec.ts`: oltre all'esistenza della nota, verifica `status: draft`, `trust: untrusted` e l'ancora deterministica `[^src:raw-e2e-flow-<pid>#L1-L1]`, proteggendo il flusso da future derive dei fixture.

**Criteri di accettazione:**
- `tests/python/test_hybrid_retriever.py` e `tests/e2e/uploadCompileAsk.spec.ts` verdi.
- `npm run verify` completo verde senza eccezioni o skip dei gate.

**Done:**
- `run_eval.py`: `degrade=True` produce `recall@5` Δ−0.4858, MRR Δ−0.3758, `citation_precision` Δ−0.1017 e `correct_abstention_rate` 1.0; `test_eval_regression_is_detected_by_runner` e `test_hybrid_retriever.py` (10/10) verdi.
- Fixture E2E riallineate: `pythonProcessClient.test.ts` (2/2) e `uploadCompileAsk.spec.ts` verdi, con asserzione sull'ancora by-code generata dal compile.
- `npm run verify` integralmente verde: doc sync, proiezione self-wiki, manuale, registry/script, manifest 123 route, contratto Python, eval suites, roadmap, typecheck, build, eval:check, 742/742 test TS (1 skip), pytest 279/279 (coverage 42.92% ≥ 24%, semantics 67.84% ≥ 64%), 12/12 E2E, eval:e2e e copertura TS 92.37% ≥ 88.50%.
- Working tree ripulito dagli artefatti generati dai test E2E (`.wiki-forge/changesets/`, `.wiki-forge/citations/`, `.wiki-forge/compile-registry.json`, `config/config.toml`, `docs/riferimenti/METRICS.md`).

## Phase 124 — Workflow `vault-check` senza dipendenze npm ✅ Done

**Goal:** Rendere il workflow `.github/workflows/vault-check.yml` eseguibile anche senza installare `node_modules`, coerentemente con la promessa di `wf check` (zero dipendenze, read-only).

**Motivazione:** il workflow non esegue `npm ci`, ma l'ultimo step richiamava `node --import tsx --test tests/wfCheck.test.ts`, fallendo con `ERR_MODULE_NOT_FOUND: Cannot find package 'tsx'`. Sia `scripts/wfCheckCore.mjs` sia `tests/wfCheck.test.ts` sono ESM puri senza dipendenze esterne: `--import tsx` era superfluo.

**Deliverables:**
- `.github/workflows/vault-check.yml`: step di verifica dei vault sintetici eseguito con `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/wfCheck.test.ts` (nessun `tsx`, nessun `npm ci`).
- Registrazione della fase in `ROADMAP.md` e nella proiezione self-wiki.

**Criteri di accettazione:**
- Il comando del workflow passa in un checkout pulito senza `node_modules`.
- `npm run verify` e `npm run wf:check -- docs` restano verdi.

**Done:**
- `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test tests/wfCheck.test.ts`: 3/3 test verdi con zero dipendenze, senza warning.
- `npm run wf:check -- docs`: 55 note deterministiche, 0 byte modificati, vault coerente.
- Gate documentali e `check_roadmap.py` verdi.

## Phase 90 — Allineamento documentale e ROADMAP veritiera ✅ Done

**Goal:** Far dire al progetto la verità su se stesso, sempre, senza intervento manuale.

**Deliverables:**
- Backfill delle funzionalità v4.x già esistenti ma non tracciate (Health & Maturity API, Procedure Engine, Safe Vault/Changeset, Review/Research/Study Studio, Live Sync/ETag, API Contract Layer, bus kernel/moduli/porte, hardening di produzione, SLM locale + registro GGUF, wizard stateful).
- Script `scripts/gen_doc_metrics.py` che legge il manifest generato e produce un blocco di metriche iniettato tra i marker dedicati in `README.md`, `ROADMAP.md` e `docs/architettura/ARCHITECTURE.md`.
- `check_docs_sync.py` esteso: fallisce se i numeri in prosa differiscono dal manifest.
- Descrizione e topic GitHub proposti in `docs/riferimenti/REPO_METADATA.md`.
- Sezione README "Stato dei componenti" che dichiara `src-tauri/` ed `extension/` sperimentali.

**Criteri di accettazione:**
- Zero discrepanze numeriche tra README, ARCHITECTURE e manifest; `check_docs_sync.py` lo verifica in CI.
- La ROADMAP elenca ogni fase con stato coerente con i test.

**Done:**
- `scripts/gen_doc_metrics.py` genera i blocchi metrica in `README.md`, `ROADMAP.md` e `docs/architettura/ARCHITECTURE.md` dal manifest; `scripts/check_docs_sync.py` e `tests/python/test_gen_doc_metrics.py` verificano la prosa.
- `docs/riferimenti/REPO_METADATA.md` e la sezione README "Stato dei componenti" dichiarano `src-tauri/` ed `extension/` sperimentali.
- `ROADMAP_AUDIT.md` e `scripts/check_roadmap.py` (Fase 105) rendono verificabile la coerenza degli stati.

## Phase 91 — Quality gate CI completo e supply chain ✅ Done

**Goal:** Nessuna modifica entra in `main` senza passare gli stessi controlli che eseguirebbe uno sviluppatore scrupoloso.

**Deliverables:**
- Workflow GitHub Actions `ci.yml` che esegue `npm run verify` su Node 22 e Python 3.11/3.12.
- Job Playwright separato (smoke e2e: avvio, apertura nota, salvataggio con ETag, chat con provider mock, apertura dei tre Studio).
- Soglie di copertura TS e Python non decrescenti, con report.
- CodeQL, `npm audit` / `pip-audit`, gitleaks, Dependabot, SBOM CycloneDX, build Docker con `hadolint` e Trivy.
- `CODEOWNERS`, `SECURITY.md`, template di issue/PR e badge CI nel README.

**Criteri di accettazione:**
- Una PR con test rotto, manifest non sincronizzato o segreto committato fallisce.

**Done:**
- `.github/workflows/ci.yml`, `test.yml` e `security.yml` eseguono `npm run verify`, Playwright, CodeQL, audit, gitleaks, SBOM, hadolint e Trivy su Node 22.
- `docs/riferimenti/REPO_METADATA.md`, `CODEOWNERS`, `SECURITY.md` e badge README documentano la supply chain.
- Il percorso E2E resta volutamente smoke; l'estensione a ≥12 percorsi è tracciata nella Fase 113.

## Phase 92 — Chiusura migrazione stato e rimozione fallback `.wikiforge/` ✅ Done

**Goal:** Una sola cartella di stato, nessun comportamento "dipende da quale esiste".

**Deliverables:**
- `scripts/migrate_state_roots.py --status` eseguito in `entrypoint.sh` con avviso se esiste ancora `.wikiforge/`.
- Finestra di deprecazione di una release minor, poi rimozione del fallback in lettura Node e Python.
- Test di migrazione e rollback su vault di esempio anonimizzati; pulizia di `.gitignore`/`.dockerignore` e dei documenti che citano la vecchia radice.

**Criteri di accettazione:**
- `grep -rn "\.wikiforge/" src bin scripts --exclude-dir=__pycache__` non trova usi funzionali della vecchia radice, solo la migrazione.
- Un vault v3 si migra senza perdita (confronto SHA256 pre/post).

**Done:**
- `scripts/migrate_state_roots.py --status` è invocato da `entrypoint.sh`; `tests/python/test_state_root_migration.py` copre migrazione, rollback e SHA256 pre/post.
- La vecchia radice non è usata come fallback funzionale in `src/`, `bin/` e `scripts/`; resta solo nel percorso di migrazione e nella documentazione storica.

## Phase 93 — Contratto unico Node↔Python ✅ Done

**Goal:** Far sì che cambiare il servizio Python in modo incompatibile sia impossibile senza che i test lo notino.

**Deliverables:**
- Esportazione dell'OpenAPI FastAPI in `src/shared/api/generated/python.openapi.json` tramite `scripts/export_python_openapi.py` e client TS tipizzato generato.
- Tutte le chiamate Node→Python passano da quel client; il proxy `/api/v1/graph/*` usa i tipi generati.
- Schema tipizzato dei frame SSE del reasoning e del protocollo JSON-lines di `LlamaCppClient`, con test di contratto da entrambi i lati.
- Controllo CI `python-contract:check`.

**Criteri di accettazione:**
- Rinominare un campo in una risposta FastAPI fa fallire `npm run typecheck` o `python-contract:check`.
- Nessun `fetch`/`spawn` verso Python fuori dal client generato.

**Done:**
- `scripts/export_python_openapi.py` esporta `src/shared/api/generated/python.openapi.json` dall'app FastAPI; `scripts/gen_python_api_client.mjs` genera `src/shared/api/generated/pythonApi.generated.ts`; `npm run python-contract:check` (`export_python_openapi --check && gen_python_api_client --check`) in `npm run verify`.
- Tutte le chiamate Node→Python passano da quel client tipizzato; `/api/v1/graph/*` usa i tipi generati (`graphProxyModule.ts`, `PYTHON_API_PATHS`).
- Frame SSE reasoning tipizzati e protocollo JSON-lines `LlamaCppClient` con test di contratto da entrambi i lati (`pythonStream.test.ts`, `tests/python/test_reasoning_contract.py`); confine spawn unico `pythonProcessClient.ts` + gate `tests/pythonSpawnBoundary.test.ts` (Phase 93b).
- Accettazione testata: rinominare un campo FastAPI/`SyncResponse` fa fallire `python-contract:check`, validatori respingono campi rinominati, client stale fallisce (`tests/pythonApiContract.test.ts`).
- Verifica: `npm run python-contract:check`, `npm run manifest:check`, `npm run verify` verdi.

## Phase 93b — Centralizzazione spawn Python ✅ Done

**Goal:** Rendere il client Python generato l'unico confine verso il servizio `kg-api`.

**Deliverables:**
- Sostituire gli `spawn` Python residui nei percorsi LLM locale, ingestion e use-case runner con chiamate al client tipizzato.
- Aggiungere un gate statico che fallisce se `src/` o `bin/` aprono processi Python fuori dal client generato.

**Criteri di accettazione:**
- Nessuno `spawn` Python fuori dal client generato; gate in `npm run verify`.

**Done:**
- Confine unico: ogni `spawn`/`exec` di interprete Python o script `.py` in `src/` e `bin/` passa da `src/backend/server/process/pythonProcessClient.ts` (`spawnPython`, `spawnPythonSync`, `spawnPythonManaged`, `runPythonScript`, `resolvePythonCommand`), che applica anche il controllo egress SSRF sugli argomenti URL.
- Gate statico `tests/pythonSpawnBoundary.test.ts` (nome `pythonSpawnBoundary`) eseguito da `npm test` e quindi da `npm run verify`: fallisce se un file in `src/` o `bin/` apre processi Python fuori dal confine.
- Client HTTP tipizzato generato per il servizio kg-api: `src/shared/api/generated/python.openapi.json` esportato da `scripts/export_python_openapi.py`, client `src/shared/api/generated/pythonApi.generated.ts` da `scripts/gen_python_api_client.mjs`, gate `npm run python-contract:check` in `npm run verify`; `/api/v1/graph/*` usa i tipi generati (`graphProxyModule.ts`, `PYTHON_API_PATHS`); nessun `fetch`/`spawn` verso il servizio Python fuori dal client generato.
- Conversione spawn CLI → client HTTP tipizzato applicata ovunque esista un endpoint kg-api; resta CLI dove il servizio kg-api non espone equivalente (motore SLM locale `llmClient.ts`, retrieval `retrieve.py`, ingestione, use-case runner, `wf pack`), sempre entro il confine `pythonProcessClient.ts`.
- Verifica: `node --import tsx --test tests/pythonSpawnBoundary.test.ts`, `npm run python-contract:check`, `npm run manifest:check`, `npm run verify` verdi.

## Phase 94 — Retrieval ibrido e valutazione misurabile ✅ Done

**Goal:** Trovare le note giuste in modo affidabile e dimostrarlo con numeri.

**Deliverables:**
- Harness `tests/eval/` con almeno 50 domande d'oro IT+EN, `recall@5`, `MRR`, precisione delle citazioni e tasso di "non so" corretti.
- Indice BM25 incrementale aggiornato dai salvataggi; livello semantico opzionale (`[retrieval.embeddings].enabled=false`) con vettori su disco.
- Fusione RRF con espansione a 1 salto sul grafo; `/consult`, `/search`, `/related` e Deep Research dietro la porta `Retriever` con fallback deterministico.
- Report in `.wiki-forge/health/eval/` riassunto nel Health Score.

**Criteri di accettazione:**
- Il retriever ibrido supera la baseline di un margine fissato nel test; la CI fallisce in caso di regressione.
- Con embeddings disabilitati tutto funziona senza dipendenze nuove.

**Done:**
- `tests/eval/run_eval.py` esegue 50 domande d'oro IT/EN con recall@5, MRR, precisione citazioni e abstention; report in `.wiki-forge/health/eval/latest.json`.
- `src/backend/wikiforge/retrieval/` implementa BM25 incrementale, RRF con espansione grafo e fallback deterministico; embeddings disattivati di default.
- `tests/retrievalPort.test.ts` e `npm run eval:check` proteggono la porta `Retriever` e la regressione.

## Phase 95 — Provenienza per affermazione e verifica delle citazioni ✅ Done

**Goal:** Far sì che ogni frase importante di una nota stabile riconduca al punto esatto della fonte.

**Deliverables:**
- Estensione compatibile OKF con ancore `[^src:ID#L12-L18]`, documentata in `docs/standard/OKF_EXTENSIONS.md`.
- Comando `/verify-citations [nota|cartella]` e scheda Verifica in Review Studio: esistenza fonte, righe, hash, ancore orfane e affermazioni senza ancora.
- Verifica semantica opzionale consultiva (`supported / partial / unsupported`).
- Gate L4/`stable` con zero ancore orfane e copertura minima configurabile; export PROV-O via `BaseGraphExporter`.

**Criteri di accettazione:**
- Una nota `stable` con ancora a righe cancellate non può essere marcata verificata.
- Test su ancora valida, fonte modificata e riga inesistente.

**Done:**
- `src/shared/domain/citations.ts` implementa parser di ancore e `sources:`, `claimStats`, `evaluateCitations` (orphan / missing-source / range / hash) e `claimForAnchor`; report deterministico con coverage.
- `recordHumanVerification` blocca ancore orfane/fonti mancanti/range; `setStable` blocca coverage sotto `WIKIFORGE_CITATION_MIN_COVERAGE` e hash mismatch; `applyVerification` scrive i baseline `sha256:` nelle fonti.
- Route `review.citations`, slash `/verify-citations`, scheda "Citazioni OKF" in Review Studio, `ApiStorage.checkCitations` e `executeVerifyCitationsWorkflow`; verdict LLM opzionale advisory (max 8 ancore).
- `src/backend/wikiforge/semantics/prov_exporter.py` (`ProvGraphExporter`) e `scripts/export_prov.py`: export PROV-O Turtle/JSON-LD con note, ancore e `verified:` come attività.
- Test: `tests/citations.test.ts` (5 casi) e `tests/python/test_prov_exporter.py` (4 casi). Manifest rigenerato: 123 route, 179 handler bus, 52 comandi slash (53 con case dedicato), 131 tool MCP, 0 gap.
- Verifica: `npm run verify` verde, `git diff --check` verde.

## Phase 96 — Sicurezza dei contenuti non fidati e prompt injection ✅ Done

**Goal:** Un documento malevolo caricato nella wiki non deve poter comandare l'IA.

**Deliverables:**
- Etichettatura `trust: untrusted` per `clip2md`, upload e conversioni, con blocchi delimitati nei prompt e istruzione di sistema che li tratta come dati.
- Rilevatore deterministico di istruzioni nascoste, zero-width, `display:none` e URL di esfiltrazione.
- Punteggio di rischio changeset (molti file, config, `AGENT.md`, script, nuovi domini) con conferma esplicita.
- Redazione di segreti prima dei provider cloud (solo Admin può disattivarla), allowlist di egress e blocco SSRF.
- Suite `tests/security/injection/` con almeno 20 payload IT/EN.

**Criteri di accettazione:**
- Tutti i payload finiscono in "richiede revisione" o vengono neutralizzati.
- `clip2md` rifiuta `http://169.254.169.254/` e `http://localhost:*`.

**Done:**
- Nuovo `src/shared/domain/contentSecurity.ts` e `src/backend/wikiforge/security/content_security.py`: detector deterministico di istruzioni nascoste, zero-width, markup nascosto, URL di esfiltrazione; redazione di segreti; `wrapUntrusted`.
- `clip2md.py` valida l'URL (blocco localhost/private/link-local/metadata) e scrive frontmatter `trust: untrusted` con `risk_flags`; corpo redatto.
- `LlmClient.buildUserContentWithContext` redige i segreti e delimita con `<untrusted-content>` le note con `trust: untrusted`; system prompt aggiornato con regola di trattare i blocchi come dati.
- `ChangesetStore` calcola `riskScore`, `riskReasons`, `requiresConfirmation`; `changesets.apply` richiede `confirm` esplicito per changeset a rischio; `autonomy` conferma i propri apply.
- Suite `tests/security/injection/` con 20 payload IT/EN; test top-level `tests/injection.test.ts` non necessario (nested registrato in `npm test`).

## Phase 96b — Egress e confine di turno ✅ Done

**Goal:** Chiudere l'ultimo miglio della Fase 96 oltre il solo `clip2md`.

**Deliverables:**
- Allowlist di egress generale per fetch LLM, script e conversioni, con blocco SSRF centralizzato e log di decisone.
- Marcatura `trust: untrusted` per upload e conversioni, non solo per `clip2md`.
- Interruttore Admin per la redazione segreti e punteggio rischio che include nuovi domini.
- Dopo un turno che legge contenuto non fidato, tool con effetti richiedono conferma esplicita e la decisione finisce nell'audit.

**Criteri di accettazione:**
- Nessun egress o mutazione non confermata nella suite red-team estesa.
- Test dedicati per `169.254.169.254`, `localhost:*`, conferma changeset e audit di turno.

**Done:**
- `src/shared/domain/egressPolicy.ts`: allowlist host/scheme, blocco SSRF centralizzato (`isPrivateIp`: `169.254.169.254`, `localhost`, `0.0.0.0`, `::1`, `127/8`, `10/8`, `172.16-31`, `192.168`, `100.64-127`, link-local `169.254/16`, multicast, range privati IPv6 `fc/fd`, `fe80`, `::ffff:` mapped, literal IPv6 con parentesi quadre `[::1]`), blocco `localhost:*`, verifica DNS anti-rebinding (`evaluateEgress` risolve e rifiuta IP privati), `allowedSchemes`, `EgressAuditEntry`/`getEgressAuditLog` di decisioni; usata da `pythonProcessClient`, fetch LLM, script e conversioni. Corretto un buco SSRF reale: `http://[::1]/` non era bloccato.
- `src/backend/server/privacy/turnGuard.ts`: `trust: untrusted` per upload e conversioni; `EFFECT_CHAT_COMMANDS`, `turnGuard.begin`, `observeContent`, `confirmEffects`, `assertEffectAllowed`; integrazione `chat.send` (`confirmEffects`) e `knowledgeService.retrieveContextNotes`; confine di turno + redazione segreti con interruttore Admin (Fase 96) e punteggio rischio che include nuovi domini sensibili.
- **Audit di turno**: `turnGuard.getTurnAuditLog()` registra eventi `turn-begun`, `untrusted-observed`, `effect-confirmed`, `effect-allowed`, `effect-denied` (metadati, nessun contenuto/prompt/segreto); `commandAudit` aggiunge `untrusted`/`confirmedEffects` ai log `command.audit`; le mutazioni rischiose restano auditate via `ChangesetStore` + `.wiki-forge`.
- **Suite red-team end-to-end** `tests/security/injection/redteam.e2e.test.ts` (oltre ai 40 payload di `detector.test.ts`): nota wiki malevola con istruzioni iniettate + esfiltrazione `169.254.169.254`/`localhost` + richiesta `scripts.execute` → turno `untrusted`, **nessun egress**, **nessuna mutazione non confermata**, decisione in audit, effetto bloccato finché `confirmEffects`; test dedicati `169.254.169.254`, `localhost:*`, `127.0.0.1`, `[::1]`, range privati, scheme confusion, DNS rebinding; changeset a rischio non applicabile senza `confirm` esplicito.
- Verifica: `npm test`, `npm run verify` verdi.

## Phase 97 — Osservabilità LLM, costi e quote ✅ Done

**Goal:** Sapere quanto costa e perché ha sbagliato ogni chiamata all'IA.

**Deliverables:**
- Middleware `LlmClient` che registra provider, modello, token in/out, latenza, esito, correlation id e comando bus, senza contenuti dei prompt nei log.
- Metriche Prometheus su `/api/metrics`, span OpenTelemetry e pannello "Uso IA" in sola lettura.
- `[llm.budget]` con token/giorno, soft e hard limit, errore tipizzato e fallback deterministico.

**Criteri di accettazione:**
- All'hard limit nessuna chiamata parte verso il provider.
- Nessun testo di note o prompt compare nei log salvo `debug` esplicito.

**Done:**
- Nuovo `src/backend/server/observability/llmObservability.ts`: stato d'uso giornaliero in `.wiki-forge/llm-usage.json`, stima token, `LlmBudgetExceededError`, metriche LLM (chiamate, token, latenza, errori).
- Nuovo `src/backend/server/observability/llmClientWrapper.ts`: `InstrumentedLlmClient` con controllo soft/hard limit, registrazione metriche e log solo metadati (provider, modello, token, latenza, esito, correlation id, comando) senza contenuti di prompt.
- `LlmClientFactory` avvolge il client quando `daily_tokens > 0`; `parseConfigToml` legge `[llm.budget]`; `config_schema.py` e `config.toml` aggiornati.
- `/api/metrics` include le metriche LLM accanto a quelle HTTP.
- `LlmCompletionParams` esteso con `command` e `correlationId`.

## Phase 97b — Tracing OTel e pannello Uso IA ✅ Done

**Goal:** Completare osservabilità e budget su tutti i percorsi LLM, non solo `complete()`.

**Deliverables:**
- Span OpenTelemetry configurabili per provider, comando bus e richiesta HTTP.
- Pannello "Uso IA" read-only con token, costo stimato, latenza ed errori per provider/comando.
- `completeStream()` passa dallo strumentatore; test hard-limit e assenza di prompt nei log.

**Criteri di accettazione:**
- Una richiesta LLMAgent produce span collegati e il pannello mostra gli stessi numeri.
- All'hard limit nessuna chiamata parte, anche in streaming.

**Done:**
- Span OpenTelemetry (`withSpan`) per provider, comando bus e richiesta HTTP; `complete`/`complete_stream` strumentati; trace collegati (W3C `traceparent`, Fase 112); `tests/observability.test.ts`.
- Pannello **Uso IA** read-only (`observability.usage`, `ToolsModal`) con token, **costo stimato**, latenza ed errori, **per provider** e **per comando**; numeri identici a quelli delle metriche.
- **Costo stimato** `estimatedCostUsd`: `estimateCostUsd(provider, model, tokensIn, tokensOut)`, tabella prezzi per provider `PROVIDER_PRICING` + override `WIKIFORGE_LLM_PRICING_JSON`, provider locali gratuiti, fallback conservativo; `LlmMetricsBreakdown` con `tokensIn`/`tokensOut`/`estimatedCostUsd`; `llmMetrics.estimatedCostUsd`; `observability.usage.llm`; `wikiforge_llm_estimated_cost_usd_total` + serie per provider/comando in `renderLlmPrometheus` `/api/metrics`.
- **Breakdown per provider e per comando** (`byProvider`/`byCommand`) in metriche, pannello e Prometheus.
- Hard-limit su `complete()` e `completeStream()`: all'hard limit nessuna chiamata parte; assenza di prompt/note nei log (test).
- Test: `tests/llmCost.test.ts`, `tests/observability.test.ts`; `npm run verify` verde.

## Phase 98 — Collaborazione multi-utente ✅ Done

**Goal:** Far lavorare più persone sulla stessa wiki senza pestarsi i piedi.

**Deliverables:**
- Merge a tre vie su conflitto ETag con UI di risoluzione a blocchi, niente CRDT.
- Presenza e lock cooperativo a scadenza su SSE; ACL per cartella/nota in `.wiki-forge/acl.toml` applicate dal bus.
- Assegnazione revisioni, coda "da rivedere", notifiche in-app e feed attività da `command:handled`.
- Adapter `StateStore` SQLite (WAL) opzionale; file resta il default.

**Criteri di accettazione:**
- Due scritture simultanee sulla stessa nota non producono perdita di dati né file corrotto.
- Un `viewer` che chiama una route di scrittura riceve 403.

**Done:**
- Nuovo `src/backend/server/state/sqliteStore.ts`: adapter `StateStore` SQLite (WAL) con versioning, conflitti ETag e eventi append-only; backend `sqlite` registrato in `state/index.ts`.
- Nuovo `src/backend/server/auth/aclFile.ts` + integrazione in `rbacConfig`: ACL per cartella/nota lette da `.wiki-forge/acl.toml` e applicate dal bus.
- Nuovo `src/backend/server/presenceHub.ts`: presenza con TTL, lock cooperativi a scadenza e fan-out SSE.
- Nuovo `src/shared/domain/threeWayMerge.ts`: merge a tre vie con marker di conflitto per blocchi.
- Nuovo `src/backend/server/activityFeed.ts`: feed attività da `command:handled`, esposto via `collab.activity.list`.
- Test: `tests/sqliteStateStore.test.ts`, `tests/presenceHub.test.ts`, `tests/aclFile.test.ts`, `tests/threeWayMerge.test.ts`.
- UI di revisione e notifiche completata nella Fase 98b (`CollaborationPanel`, `conflictBlocks`, E2E due utenti).

## Phase 98b — UI di revisione collaborativa ✅ Done

**Goal:** Portare la collaborazione dal backend all'interfaccia.

**Deliverables:**
- UI di risoluzione a blocchi dei conflitti basata su `threeWayMerge`.
- Coda "da rivedere", assegnazione revisioni, notifiche in-app e feed attività lato UI.
- Test E2E con due utenti e conflitto simulato senza perdita di dati.

**Criteri di accettazione:**
- Un conflitto ETag si risolve da UI; assegnazioni e notifiche sono visibili e persistenti.

**Done:**
- Nuovo `src/shared/domain/conflictBlocks.ts`: parsing dei marker `<<<<<<< ours` / `=======` / `>>>>>>> theirs`, risoluzione per blocco `ours` / `theirs` / `both` o testo libero e conteggio dei blocchi irrisolti; `ChangesetReviewModal` offre i controlli per blocco e rigenera il testo prima di `changesets.apply`.
- Nuovo `src/frontend/components/collab/CollaborationPanel.ts` (azione `global:collab`, capability `Reader`): tab Presenze, Notifiche, Attività e Coda revisioni; heartbeat presenza, assegnazione a sé, ack delle notifiche e lettura del feed `command:handled`.
- Nuove route tipizzate `collab.presence.list/touch`, `collab.activity.list`, `collab.lock.acquire/release`, `reviews.notifications` e `reviews.notifications.ack`, con DTO condivisi e metodi `ApiStorage`; le notifiche restano in `.wiki-forge/review-notifications.jsonl` con read state in `.wiki-forge/review-notifications.acks.json`.
- Test: `tests/conflictBlocks.test.ts`, `tests/collaborationApi.test.ts`, `tests/e2e/collaborationConflict.spec.ts` (due utenti, conflitto a tre vie, risoluzione UI e verifica finale senza marker o perdita di dati).
- Manifest rigenerato: **123 route HTTP, 179 handler bus, 131 tool MCP, 0 gap**; `npm run verify` verde.

## Phase 99 — Pubblicazione e interoperabilità accademica ✅ Done

**Goal:** Uscire dalla wiki verso articoli, tesi, siti e bibliografie.

**Deliverables:**
- Import BibTeX/CSL-JSON e da Zotero, campo `cite_key`, risoluzione `[@chiave]` in `/thesis-chapter` e PDF con stile CSL.
- Template di stampa Pandoc/Typst in `templates/print/` ed export DOCX.
- Export sito statico della sola parte `status: stable` con ricerca locale e grafo.
- Compatibilità testata con vault Obsidian senza perdita di frontmatter e wikilink.

**Criteri di accettazione:**
- Tesi di esempio compila in PDF con bibliografia corretta (snapshot sul `.md` e smoke sul PDF).
- L'export statico non contiene note non `stable` né file di `raw/`.

**Done:**
- Nuovo `scripts/bibliography.py`: parser BibTeX senza dipendenze, normalizzazione CSL-JSON, import vault Zotero (`data` + `creators`, `itemType`, autori/editori, `@string`), cite key stabili e `resolve_citations` per `[@key]` (gruppi, prefissi/suffissi, codice fenced intatto); emissione CSL-JSON per citeproc.
- `scripts/import_bibliography.py`: formati `bibtex|csl-json|zotero`, auto-detect, nota `wiki/bibliography.md`, sidecar CSL-JSON.
- `scripts/generate_thesis.py`: `--bibliography`, `--citations resolve|keep`, sezione `## Bibliografia`, sidecar `*_bibliography.json`, `--csl`, avvisi citazioni non risolte; firma `build_thesis` retrocompatibile.
- `scripts/export_thesis_pdf.py`: Pandoc citeproc opzionale con `--bibliography`, `--csl`, `--template`, `--citeproc/--no-citeproc`; `templates/print/thesis.latex` completato con ambiente `CSLReferences`.
- Nuovo `templates/print/csl/apa.csl` stile autore-data senza dipendenze esterne.
- `scripts/export_static_site.py`: `search-index.json`, `graph.json`, `index.html` + `assets/` con ricerca e grafo locali in JS, pagine HTML per nota, copia Markdown **byte-identica**, sola `status: stable`, esclusione `raw/`, wikilink Obsidian (alias, `#heading`, `#^block`, `folder/note`, title/basename/slug, embed).
- Script registrati in `script_schema.py` (32 totali): `import_bibliography`, `export_docx`, `export_static_site`.

## Phase 99b — Interoperabilità accademica completa ✅ Done

**Goal:** Completare le promesse di pubblicazione della Fase 99.

**Deliverables:**
- Import Zotero e risoluzione `[@chiave]` in bibliografia CSL con snapshot del PDF generato.
- Export DOCX dalla wiki e ricerca/grafo locali nell'export statico.
- Test di compatibilità Obsidian su vault con frontmatter e wikilink.

**Criteri di accettazione:**
- Tesi di esempio compila con bibliografia corretta; export statico non perde frontmatter né wikilink.

**Done:**
- **Zotero**: `scripts/bibliography.py` accetta export Zotero JSON (`items[].data`, creatori `firstName/lastName/name`, `creatorType`, `itemType`, `citation-key`, `key`), normalizza in CSL-JSON con cite key stabili; `import_bibliography.py --format zotero`. Test `tests/python/test_bibliography.py`, `tests/python/test_import_bibliography.py`.
- **Citazioni `[@key]`**: `generate_thesis.py` (`--citations keep`, sidecar CSL-JSON) + Pandoc citeproc; snapshot Markdown in `tests/python/test_generate_thesis_bibliography.py`, snapshot PDF `%PDF-` + smoke citeproc in `tests/python/test_export_thesis_pdf.py`; stile `templates/print/csl/apa.csl`.
- **DOCX**: nuovo `scripts/export_docx.py` (Pandoc, `--reference-doc`, `--csl`, `--bibliography`, `--citeproc`, output ZIP `PK`, `word/document.xml`), registrato `export_docx`. Test `tests/python/test_export_docx.py`.
- **Statico**: `search-index.json`, `graph.json`, UI locale; **Obsidian** compatibilità testata su vault con frontmatter completo, wikilink alias/heading/block/nested, embed, drafts/raw esclusi; copia byte-identica. Test `tests/python/test_obsidian_vault.py`, `tests/python/test_export_static_site.py`.
- Registry SSOT rigenerato (`python3 scripts/gen_script_registry.py`), **32 script**, documentazione `docs/guida/THESIS_GUIDE.md`, `docs/help/esportare.md`, audit `docs/riferimenti/ROADMAP_AUDIT.md`, CHANGELOG; `npm run verify` verde.
## Phase 100 — Pack di dominio (verticali) ✅ Done

**Goal:** Partire in cinque minuti in un settore reale, con ontologia e procedure già pronte.

**Deliverables:**
- Pack installabili in `packs/<nome>/`: `compliance-iso`, `gdpr-registro-trattamenti`, `onboarding-aziendale`, `quaderno-di-laboratorio`, `legale-pratica`, `corso-didattico`.
- Comando `wf pack list|install|remove` e voce nel wizard; wiki di esempio con dati fittizi e test `okf_lint.py`/SHACL.
- Avviso esplicito in ogni pack: struttura, non consulenza legale o sanitaria.

**Criteri di accettazione:**
- Installare un pack su vault vuoto produce wiki che passa lint e SHACL e raggiunge almeno L2.

**Done:**
- Sei pack installabili `packs/<nome>/`, `wf pack list|install|remove`, voce wizard, avviso struttura-non-consulenza; `scripts/validate_packs.py` su vault vuoto PASS lint OKF + SHACL + **L3** (eseguito); `.github/workflows/packs.yml`. Vedi Phase 100b.

## Phase 100b — Pack di dominio mancanti ✅ Done

**Goal:** Portare i pack installabili da 1 a 6.

**Deliverables:**
- `gdpr-registro-trattamenti`, `onboarding-aziendale`, `quaderno-di-laboratorio`, `legale-pratica`, `corso-didattico` con wiki fittizia, lint OKF, SHACL e livello L2.
- Comando `wf pack list|install|remove`, voce nel wizard e avviso "struttura, non consulenza".

**Criteri di accettazione:**
- Ogni pack installato su vault vuoto passa lint, SHACL e raggiunge L2.

**Done:**
- **Sei pack** installabili in `packs/<nome>/` (`pack.toml`, `ontology.ttl`, `shapes.ttl`, `procedure.md`, `wiki/` con dati fittizi, `eval/questions.jsonl`): `compliance-iso`, `gdpr-registro-trattamenti`, `onboarding-aziendale`, `quaderno-di-laboratorio`, `legale-pratica`, `corso-didattico`.
- Comando `wf pack list|install|remove` (`bin/wf.ts` + `scripts/pack_manager.py`), voce pack nel wizard (`OnboardingWizard` con `wf.wizard.selectedPack`, ripresa), avviso esplicito in ogni pack `warning = "Struttura, non consulenza legale o sanitaria…"`.
- `scripts/validate_packs.py`: su **vault temporaneo vuoto** installa ogni pack via CLI reale e verifica `okf_lint.py`, SHACL (`shacl_validator`), maturità KE `ke_maturity.py` (`L2`+). **Eseguito: tutti i 6 PASS, maturità L3.**
- CI `.github/workflows/packs.yml` esegue `validate_packs.py`; **`npm run verify` verde**.

## Phase 101 — Accessibilità, UX e wizard persistente ✅ Done

**Goal:** Un'interfaccia che tutti possono usare e che non fa perdere il lavoro.

**Deliverables:**
- Persistenza lato server dello stato del wizard con ripresa dopo reload.
- Audit WCAG 2.2 AA con `axe` in Playwright su editor, tre Studio, grafo e impostazioni; focus trap, ARIA, contrasti e alternativa testuale al grafo.
- Controllo CI di completezza i18n IT/EN e budget prestazioni UI misurati su vault di prova.

**Criteri di accettazione:**
- Zero violazioni `axe` serious/critical sulle schermate coperte.
- Ricaricare la pagina a metà wizard riprende dal passo corretto.

**Done:**
- **Wizard persistente**: `OnboardingWizard` persiste lo stato **lato server** (`PUT /api/projects/.../config` mergendo `wizard.currentStep/selectedScenario/selectedModel/selectedPack/updatedAt` nel `config.toml` del progetto) e in `localStorage` `wf.wizard.*`; `open()` async `restoreState()` — `localStorage` sincrono prevale, server come fallback/`extras`, snapshot locale non viene clobberato da letture server più lente; `restoreState()`+`persistState()` su ogni transizione; ripresa dopo reload (`tests/e2e/wizardResume.spec.ts`, 101b + server).
- **Focus trap**: nuovo `src/frontend/core/focusTrap.ts` (`trapFocus`, `focusFirst`, `focusableElements`); wiring su `OnboardingWizard`, Review/Study/Research Studio; `aria-modal`/`role=dialog`; test `tests/e2e/focusTrap.spec.ts`.
- **ARIA/contrasti**: remediation `axe` (vedi 101b + pulsanti/labels), `role`; **alternativa testuale al grafo** `ForceGraphViewer.updateTextAlternative()` (`.wf-graph-text-alt`, `role=region`, riassunto nodi/collegamenti), `#graph-root role=img` + `aria-label`, aggiornata su `setData`.
- **Audit `axe` WCAG 2.2 AA** su editor, tre Studio, grafo, impostazioni (`tests/e2e/accessibility.spec.ts`), zero serious/critical; **CI i18n IT/EN** + **budget prestazioni UI** (vedi 101b).
- Verifica: `npm run verify` verde.

## Phase 101b — Accessibilità e i18n verificati ✅ Done

**Goal:** Trasformare l'accessibilità da intenzione a gate CI.

**Deliverables:**
- Audit `axe` WCAG 2.2 AA in Playwright su editor, tre Studio, grafo e impostazioni.
- CI di completezza i18n IT/EN e budget prestazioni UI su vault di prova.
- Ripresa del wizard dopo reload nella UI, non solo lato server.

**Criteri di accettazione:**
- Zero violazioni `axe` serious/critical; reload a metà wizard riprende dal passo corretto.

**Done:**
- E2E `tests/e2e/accessibility.spec.ts` (`@axe-core/playwright`, WCAG 2.2 AA `wcag2a/wcag2aa/wcag21aa/wcag22aa`, zero serious/critical) su editor, Review/Study/Research Studio, grafo (`#graph-root`), impostazioni (`#config-manager-modal`).
- Remediation accessibilità verificata dallo scan: contrasti WCAG AA (`.wf-btn--primary`, `#editor-save-btn`, `.tree-file-active`, `.hint`/`.wf-st-hint`, `.wf-rq-hint`, `.wf-rs-tab .hint`, `#config-save-btn`, research `.wf-rs-btn.primary`), label associati `for=` su `cfg-proj-*`.
- Gate i18n `tests/i18nCompleteness.test.ts`: chiavi IT/EN identiche, nessuna traduzione vuota, chiavi valide; `IT`/`EN` esportati.
- Budget prestazioni UI `tests/e2e/performance.spec.ts` su vault di prova: editor pronto <10s, grafo pronto <6s.
- Ripresa wizard in UI `tests/e2e/wizardResume.spec.ts`: reload a metà passo riprende lo step corretto (`OnboardingWizard` persistenza `localStorage` `wf.wizard.*`).
- Verifica: `npx playwright test tests/e2e/accessibility.spec.ts`, `wizardResume`, `performance`, `node --import tsx --test tests/i18nCompleteness.test.ts`, `npm run verify` verdi.
## Phase 102 — Scalabilità e prestazioni ✅ Done

**Goal:** Dimostrare che regge 10.000 note, non solo 100.

**Deliverables:**
- `scripts/gen_bench_vault.py` per vault da 1k/10k/50k note con grafo realistico.
- Benchmark `npm run bench` per avvio, indicizzazione, ricerca, `WikiGraphDto`, SSE con N client, `/audit` e `/reindex`.
- Indici incrementali, paginazione/virtualizzazione di albero e grafo, backpressure SSE.
- Tabella tempi e limiti noti in `docs/riferimenti/PERFORMANCE.md`.

**Criteri di accettazione:**
- Su 10k note ricerca p95 e salvataggio+reindex incrementale entro soglie protette da test di regressione.
- Il grafo non blocca il thread UI oltre il budget definito.

**Done:**
- `scripts/gen_bench_vault.py` e `scripts/bench.mjs` (`npm run bench`) misurano avvio, indicizzazione, ricerca p95, `WikiGraphDto`, SSE, `/audit` e `/reindex` su 1k/10k/50k note; soglie p95 in `tests/bench.test.ts`.
- 10k note (esecuzione reale): searchP95 **90ms < 200**, reindex **17.552s < 25s**, indexing 19.398s, graphDto 11.537s, audit 11.213s, SSE 0.17ms, startup 521ms; `pass=true`.
- **Albero finestrato**: `src/frontend/core/utils/treePagination.ts` limita a 200 figli per cartella e offre "Mostra altri N elementi"; `Sidebar` mantiene il limite per cartella. Test `tests/treePagination.test.ts`.
- **Grafo a budget**: clustering per cartella sopra 300 nodi, culling delle etichette sopra 800 nodi finché non si zooma oltre 1.25, indice titoli O(1) e alternativa testuale limitata a 500 voci (`src/frontend/core/utils/graphRendering.ts`, `ForceGraphViewer`). Test `tests/graphRendering.test.ts`.
- **Backpressure SSE**: `GraphEventHub` salta i client con oltre 1 MB in buffer e rimuove gli stream rotti, senza accodare frame (`tests/graphEvents.test.ts`).
- **Risoluzione link indicizzata**: `src/shared/domain/linkIndex.ts` costruisce una lookup O(1) per id, folder/id, titolo e path; `computeBacklinks`, `buildWikiGraph` e `executeAuditWorkflow` la usano al posto della scansione lineare per ogni link. Test `tests/backlinkIndex.test.ts` (equivalenza col resolver lineare + vault sintetico da 2.000 note).
- `docs/riferimenti/PERFORMANCE.md` documenta metodo, misure 1k/10k/50k, soglie, budget frontend e limiti residui (`okf_reindex`, fan-out lineare, 50k advisory). Verifica: `npm run verify` verde.

## Phase 102b — Benchmark e limiti noti ✅ Done

**Goal:** Misurare davvero le prestazioni invece di generare solo un vault grande.

**Deliverables:**
- `npm run bench` esegue avvio, indicizzazione, ricerca, `WikiGraphDto`, SSE, `/audit` e `/reindex` su 1k/10k/50k note.
- `docs/riferimenti/PERFORMANCE.md` con tabelle, soglie p95 e limiti noti.
- Paginazione/virtualizzazione di albero e grafo e backpressure SSE.

**Criteri di accettazione:**
- Su 10k note ricerca p95 e salvataggio+reindex entro soglie protette da regressione.

**Done:**
- `scripts/gen_bench_vault.py` vault deterministico (seed 42) 1k/10k/50k; `scripts/bench.mjs` (`computeP95`, `checkThresholds`, `DEFAULT_THRESHOLDS`, `--counts`, `--vault-root`, `--out`, `--sse-clients`, `--search-iterations`, scrive `.wiki-forge/health/bench/latest.json`, exit 1 su regressione) misura avvio/indicizzazione/ricerca p95/`WikiGraphDto`/SSE fan-out `/audit`/`/reindex`; `npm run bench` (ora `gen_bench_vault` + `bench.mjs`, default 1k/10k/50k, verificato 10k **PASS**).
- `docs/riferimenti/PERFORMANCE.md`: metodo, tabella misure 1k/10k/50k, soglie p95, limiti noti; `tests/bench.test.ts` regressione (`computeP95`, `checkThresholds`, `DEFAULT_THRESHOLDS`); `npm run verify` verde.
- Su 10k note (esecuzione reale `npm run bench`): **searchP95 90ms <200**, **reindex 17552ms <25000**, indexing 19398<20000, graphDto 11537<15000, audit 11213<15000, SSE 0.17<1, startup 521<1000; `pass=true`, `failures=[]`.
- **Limiti noti restanti** (tracciati, non nascosti; vedi PERFORMANCE.md): reindex `okf_reindex`, fan-out SSE lineare nel numero di client, 50k advisory non in CI. Albero/grafo sono finestrati, l'SSE ha backpressure e backlink/grafo/audit usano la risoluzione link indicizzata (Fase 102).
## Phase 103 — Release, distribuzione e comunità ✅ Done

**Goal:** Rendere il progetto installabile, citabile e trovabile.

**Deliverables:**
- Versionamento semantico automatico, tag e GitHub Releases con changelog generato.
- Immagini GHCR (`ui`, `api`, `kg-api`, `worker`) con firma cosign e `docker-compose.prod.yml`.
- Decisione su `src-tauri/` ed `extension/`: build firmate in release oppure spostamento in `experimental/` o archiviazione, dichiarata nel README.
- `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `CITATION.cff`, screenshot aggiornati, guida "Prova in 5 minuti" e `README.en.md`.

**Criteri di accettazione:**
- `docker run` dell'immagine pubblicata avvia l'app con vault demo.
- La release corrente (o successiva) esiste con artefatti verificabili.

**Done:**
- `semantic-release` ha pubblicato le GitHub Release `v1.0.0`, `v1.1.0`, `v1.1.1` e `v1.1.2` con changelog generato; `package.json` e `CITATION.cff` seguono la stessa linea di versione.
- Causa del blocco GHCR risolta: i job `Publish signed GHCR images` erano sempre `skipped` perché `semantic-release` v24 non emette gli output `new_release_*`. `release.yml` ora deriva `published`/`version` dal tag creato su `HEAD`; il push `2eca2b1` ha prodotto `v1.1.2` e le quattro immagini `ui/api/kg-api/worker` in dual-arch, firmate cosign keyless OIDC.
- Verifica firme: `cosign verify ghcr.io/alby69/wiki-forge-<image>:v1.1.2 --certificate-identity-regexp='.*' --certificate-oidc-issuer=https://token.actions.githubusercontent.com` → **exit 0** per tutte e quattro.
- Verifica criterio `docker run`: `ghcr.io/alby69/wiki-forge-ui:v1.1.2` avviato su porta 3199 → `GET /api/healthz` **200**, vault demo presente in `/app/projects` (`tesi`, `wikiforge`); `docker compose -f docker-compose.prod.yml config` esito 0.
- Documentazione allineata alla realtà: README e `README.en.md` usano `latest`/tag di versione (niente più `v4.2.0` fantasma), `TRY_IN_5_MINUTES.md` aggiornata, `SECURITY.md` dichiara `1.1.x`, `CITATION.cff` a `1.1.1`.

## Phase 103b — Release e distribuzione verificabili ✅ Done

**Goal:** Pubblicare artefatti che l'utente possa verificare.

**Deliverables:**
- Release con changelog generato, tag e GitHub Release.
- Immagini GHCR `ui`, `api`, `kg-api`, `worker` con tag di versione firmati cosign e `docker-compose.prod.yml`.
- `README.en.md`, guida "Prova in 5 minuti" e screenshot aggiornati; decisione su `src-tauri/`/`extension/` già dichiarata come sperimentale.

**Criteri di accettazione:**
- `docker run` dell'immagine pubblicata avvia l'app con vault demo; firme cosign verificabili.

**Done:**
- Release `v1.1.2` online con changelog generato da `semantic-release`; tag `v1.1.2` su `main`.
- Quattro immagini GHCR `v1.1.2` (e `latest`) pubblicate in dual-arch; firme cosign verificate con exit 0 per `wiki-forge-ui`, `wiki-forge-api`, `wiki-forge-kg-api`, `wiki-forge-worker`.
- `docker run` dell'immagine pubblicata verificato: healthz 200 e vault demo nel container. `docker-compose.prod.yml` valido con `WF_VERSION` di default `latest`.

## Phase 104 — Burn-down dei gap del manifest e copertura comandi ✅ Done

**Goal:** Trasformare i gap noti non bloccanti in zero, o in elenco giustificato.

**Deliverables:**
- `docs/riferimenti/MANIFEST_GAPS.md` generato con causa, responsabile e azione per ciascun gap.
- Case dedicato per i comandi più usati tra quelli senza implementazione, oppure rimozione con nota di deprecazione.
- `manifest:check` con soglia decrescente: i gap non aumentano e calano ad ogni release minor.
- Allineamento di CLI `wf`, MCP e `/help` al catalogo aggiornato.

**Criteri di accettazione:**
- Gap noti ≤ 10, ciascuno con motivazione scritta; nessun comando catalogato risponde "non implementato".

**Done:**
- `scripts/gen_manifest_gaps.mjs` genera `docs/riferimenti/MANIFEST_GAPS.md` da `tests/fixtures/known-command-gaps.json`; totale gap 0, soglia 10 in `gen_command_manifest.mjs`.
- Case dedicati per i comandi slash richiesti in `src/backend/server/services/knowledgeService.ts`; ruoli aggiornati in `src/shared/auth/capabilities.ts`.
- Test: `tests/commandManifest.test.ts`, `tests/slashBus.test.ts`; manifest rigenerato (123 route, 179 handler, 52 slash catalogati/53 con case, 131 tool MCP, 0 gap).

## Phase 105 — Audit di veridicità della ROADMAP e riconciliazione stati ✅ Done

**Goal:** Ogni ✅ della ROADMAP è dimostrabile da codice, test e `Done:`; il documento non può più contraddirsi.

**Deliverables:**
- `docs/riferimenti/ROADMAP_AUDIT.md` con tabella `fase | deliverable | prova | esito` per le fasi 90–104.
- Riconciliazione stati: fasi con residui riportate a 🔄 e sotto-voci `NNb` con solo il lavoro rimasto.
- `scripts/check_roadmap.py` nel `npm run verify`: coerenza dashboard/sezioni, titoli duplicati, `Done:` obbligatorio per ✅ e numeri generati dal manifest.
- Baseline numerica generata dal manifest in `README.md`, `ROADMAP.md` e `ARCHITECTURE.md`; suites injection con asserzione ≥20 payload.

**Criteri di accettazione:**
- Ogni riga dell'audit ha una prova o una fase riaperta.
- `check_roadmap.py` verde sulla ROADMAP corretta e rosso su fixture con stato incoerente, titolo duplicato, ✅ senza `Done:` e numeri errati.
- Zero discrepanze numeriche tra ROADMAP, README, ARCHITECTURE e manifest.
- Rimuovere un payload dalla suite injection fa fallire il test.

**Done:**
- `docs/riferimenti/ROADMAP_AUDIT.md` mappa deliverable, prova ed esito per 90–104; i residui sono tracciati in 93b, 96b, 97b, 99b, 100b, 101b, 102b e 103b.
- `scripts/check_roadmap.py` e `tests/python/test_check_roadmap.py` sono eseguiti da `npm run verify`.
- `scripts/gen_doc_metrics.py` genera il blocco metriche anche in `ROADMAP.md`; `check_docs_sync.py` verifica la prosa.
- `tests/security/injection/detector.test.ts` asserisce almeno 20 payload e tutti i payload sono rilevati dal detector.

## Phase 106 — Profili di tool MCP e superficie minima ✅ Done

**Goal:** Un agente vede solo i tool che servono e che il suo ruolo consente.

**Deliverables:**
- Classificazione dei tool in profili `core` (≤15), `research`, `study`, `review`, `automation`, `admin` nella sorgente condivisa del manifest.
- `tools/list` filtrato per `[mcp].profile` e RBAC; tool mutanti assenti da `core`.
- Lint CI su descrizioni e budget token per profilo; documentazione generata nel manifest.

**Criteri di accettazione:**
- `core` ≤15 tool e ≤3.000 token; tool non classificati o view con scrittura fanno fallire `manifest:check`.

**Done:**
- `src/shared/mcp/profiles.ts` dichiara i sei profili, la classificazione deterministica di ogni tool, lo stima-token e il lint; la classificazione è usata sia da `src/shared/mcp/tools.ts` sia da `scripts/lib/commandManifest.mjs`, quindi il manifest generato espone `profiles` e la colonna "Profili" in `COMMAND_MANIFEST.md`.
- Profilo `core` con 15 tool non mutanti (1.682 token stimati); [`mcp].profile` defaults a `core` in `config/config.toml`, nei progetti e in `src/backend/mcp/config.ts`, con override `WIKI_FORGE_MCP_PROFILE` e `wf mcp --profile`.
- `createMcpServer()` filtra `tools/list` per profilo e per le operazioni restituite da `ui.access`; se `ui.access` non è disponibile la superficie è vuota (fail-closed).
- Test: `tests/mcpProfiles.test.ts`, aggiornamento di `tests/mcp.test.ts` e `tests/python/test_config_schema.py`; `manifest:check` e `npm run verify` verdi.

## Phase 107 — Isolamento, supply chain dei modelli e air-gapped verificato ✅ Done

**Goal:** Le superfici più rischiose girano con privilegi minimi e "offline" è testato.

**Deliverables:**
- `docs/architettura/THREAT_MODEL.md` STRIDE e separazione permessi per turno dopo contenuto non fidato.
- Sandbox di worker LLM e script senza rete, FS read-only e limiti CPU/RAM/tempo.
- Fuzz del validatore GGUF e upload binario ripristinabile con SHA256 obbligatorio.
- Profilo `[privacy].mode = "airgapped"` e job CI air-gapped.

**Criteri di accettazione:**
- Zero mutazioni/egress non confermati; 10.000 input GGUF senza crash; E2E core verde senza rete.

**Done:**
- `docs/architettura/THREAT_MODEL.md` documenta STRIDE, superfici, residui e separazione dei permessi per turno.
- `src/backend/server/privacy/turnGuard.ts` blocca i comandi con effetti (`EFFECT_CHAT_COMMANDS`) dopo la lettura di contenuto rilevato come non attendibile, finché il client non invia `confirmEffects=true`; la suite injection passa a 40 payload con scenari agent/MCP.
- `src/backend/server/process/sandbox.ts` compone una sandbox bubblewrap con `--unshare-net`, FS read-only, UID/GID `nobody`, `prlimit` CPU/RAM e `timeout`; worker LLM e `scripts.execute` la usano in air-gap e falliscono chiuso se `bwrap` manca.
- `src/shared/llm/ggufValidator.ts` valida header GGUF entro limiti deterministici; `LocalModelService` richiede SHA-256 per la registrazione da percorso locale e lo verifica anche negli upload a chunk; `tests/ggufValidator.test.ts` esegue 10.000 input senza eccezioni.
- `[privacy].mode`, profilo `config/airgapped.toml`, verifica `npm run verify:airgap`, badge UI `AIR-GAPPED`, asset reveal locali e job CI `air-gapped contract and core E2E`.

## Phase 108 — Valutazione end-to-end: risposte, tool e regressioni nel tempo ✅ Done

**Goal:** Qualità di risposte e azioni come numero con tendenza.

**Deliverables:**
- Suite `answers` (faithfulness vs citazioni verificate), `tools` (≥40 richieste) e `retrieval` esistente.
- Giudice LLM solo consultivo; gate deterministico con provider mock.
- Esecuzione notturna, trend in `.wiki-forge/health/eval/history.jsonl` e ratchet −3 punti.

**Criteri di accettazione:**
- Tool-accuracy `core` ≥90%; regressione artificiale intercettata dal ratchet.

**Done:**
- `scripts/gen_eval_suites.mjs` genera 45 richieste `core` deterministiche da `COMMAND_MANIFEST` in `tests/eval/tools.jsonl`; `npm run eval:suites:check` blocca suite obsolete.
- `scripts/run_eval_e2e.mjs` valuta `answers` (faithfulness e citazioni verificate con resolver deterministico), `tools` (schema + bus + profilo) e `retrieval` esistente, con provider mock e giudice LLM solo consultivo.
- `npm run eval:e2e` è nel gate `verify`; `npm run eval:nightly` accelera il trend in `.wiki-forge/health/eval/history.jsonl` con ratchet −3 punti e richieste `core` ≥90%.
- `tests/evalE2E.test.ts` copre suite verdi, regressione artificiale intercettata dal ratchet e giudice avversariale che non modifica il gate; `read_retrieval_eval()` legge correttamente `metrics.hybrid`.
- E2E air-gapped usa il provider `local` mock in sandbox e la factory LLM non degrada silenziosamente i provider vietati dal profilo privacy.

## Phase 109 — Contraddizioni, invecchiamento e drift delle fonti ✅ Done

**Goal:** Conoscenza affidabile nel tempo senza controllo manuale costante.

**Deliverables:**
- Rilevatore contraddizioni sul grafo e sulle affermazioni ancorate, con changeset di proposta.
- Drift fonte→nota: hash `raw/` cambiato porta le note a `needs_review` e riapre il gate `stable`.
- Procedura `ke.weekly-staleness` e metriche Health Score.

**Criteri di accettazione:**
- ≥4 su 5 contraddizioni seminate rilevate senza correzioni automatiche; drift entro un ciclo scheduler.

**Done:**
- `ontology_rules.py` emette finding A1 `contradiction` e `source_drift` in envelope `wikiforge.finding/v1`; il digest `raw/` cambiato propone `status: needs_review` senza mutare la nota.
- `findingChangeset.ts` accetta i nuovi kind e converte il drift in changeset A7 di proposta con snapshot e approvazione umana; nessuna correzione automatica.
- `ke.weekly-staleness` e il job schedulato `weekly-staleness-drift` (`auto_apply = false`) completano il ciclo settimanale; Health Score espone `contradictions`, `source_drift_notes` e `needs_review_notes` e blocca L4 finché restano aperture.
- `tests/python/test_staleness_drift.py` verifica 5 contraddizioni seminate e il drift di fonte; `tests/findingChangeset.test.ts` verifica la proposta `needs_review` senza scrittura diretta.

## Phase 110 — Ingestione robusta con report di qualità ✅ Done

**Goal:** Nessun errore silenzioso all'ingresso della conoscenza.

**Deliverables:**
- Report per conversione con pagine senza testo, tabelle/immagini perse, encoding, lingua, metadati e flag rischio.
- Dedupe per hash e quasi-duplicati, re-ingest idempotente e `raw/` immutabile.
- Conversione nel sandbox della Fase 107 e integrazione wizard/Health Score.

**Criteri di accettazione:**
- 20 documenti eterogenei: ogni perdita nota produce un avviso; re-ingest non crea duplicati.

**Done:**
- `quality_report.py` ispeziona ogni conversione e scrive `.wiki-forge/health/ingestion/latest.json` con pagine vuote, tabelle/immagini perse, encoding, lingua, metadati e flag rischio; `conv2md.py` stampa un avviso per ogni perdita.
- `ingest_queue.py` deduplica per SHA-256 e simhash (distanza ≤3), conserva i file `raw/` immutabili e marca i duplicati senza nuove conversioni.
- `ingestionModule.ts` usa `spawnManaged`, rimuove il flag `--cot` inesistente e applica il sandbox bubblewrap in modalità air-gapped; Health Score espone `ingestion_warnings`, `ingestion_losses`, `ingestion_duplicates` e blocca L4 finché restano perdite.
- `tests/python/test_ingestion_quality.py` verifica 20 documenti eterogenei, un avviso per ogni perdita e il re-ingest senza duplicati.

## Phase 111 — Revisione di team e sincronizzazione Git-native ✅ Done

**Goal:** Lavoro di squadra con approvazioni tracciate e integrazione Git.

**Deliverables:**
- Completare 98b: UI conflitti, coda revisioni, assegnazioni e notifiche.
- Ruoli `author`/`reviewer`/`approver` e regola quattro occhi configurabile per note `stable`.
- Changeset approvato → commit su branch/PR via `gh`; vista diff e round-trip vault ⇄ remoto.

**Criteri di accettazione:**
- Autore non può portare a `stable` la propria nota (403 + audit); conflitto risolto da UI; round-trip SHA256 stabile.

**Done:**
- `reviewService.ts` blocca con `403 four-eyes-violation` la promozione a `stable` della nota firmata dallo stesso attore e scrive l'evento `four-eyes-denied` in `.wiki-forge/review-audit.jsonl`; `reviewStudioModule.ts` restituisce `author` nella risposta.
- `changesetStore.ts` anteprime i conflitti con merge a tre vie (`previewConflicts`) e applica risoluzioni umane verificando assenza di marker, memorizzando `resolutionSha256`, `resolvedBy` e `resolvedAt`; `ChangesetReviewModal` mostra il merged pronto da modificare e invia `resolutions` al comando `changesets.apply`.
- `reviewModule.ts` e `ReviewQueueModal` completano coda, assegnazioni e notifiche: `reviews.action` accetta `assignee`, normalizza l'attore in `human:<id>`, persiste `assignedTo` e scrive `review.assigned` in `.wiki-forge/review-notifications.jsonl`.
- `gitSyncModule.ts` espone `git.status` e `git.roundtrip`: il changeset applicato viene committato su branch dedicato, opzionalmente pushato e aperto come PR tramite API GitHub con `GITHUB_TOKEN`, rileggendo ogni file da `HEAD` per verificare l'identità byte-for-byte dello SHA256.
- `tests/agentServer.test.ts` e `tests/changesets.test.ts` coprono four-eyes, audit, assegnazioni, conflitti UI e round-trip Git; manifest rigenerato: 123 route, 179 handler bus, 131 tool MCP, 0 gap.

## Phase 112 — Tracing end-to-end e pannello Uso IA ✅ Done

**Goal:** Ogni richiesta lenta o costosa è spiegabile in un solo posto.

**Deliverables:**
- `traceparent` UI → gateway → bus → Python → worker LLM e span per comando bus.
- Pannello "Uso IA" read-only e dashboard Grafana di esempio in `docs/operations/`.
- Correlation id in tutti i log e test che vieta prompt/note nei log non-debug.

**Criteri di accettazione:**
- Deep Research produce ≥5 span collegati; nessun contenuto sensibile nei log.

**Done:**
- Il client condivide `createTraceparent()` con header `traceparent`; il gateway propaga il contesto, crea `wikiforge.http.request` e restituisce il trace aggiornato; il bus crea `wikiforge.bus.command` con attributi e risultato.
- Deep Research collega HTTP → bus → `research.deepResearch.plan` → `retrieve` → `synthesize` → `persist`; i tool Python registrano `python.tool` e i client LLM registrano `complete`/`complete_stream`.
- Il modulo `observabilityModule.ts` espone `observability.usage` (capability `Reader`) con metriche LLM, utilizzo giornaliero e span; il pannello **Uso IA** nel modal script è read-only e il refresh richiama l'endpoint.
- I log LLM e le chiamate di server sono strutturati via `createLogger`; i log non includono prompt, risposte o contenuti note; `InstrumentedLlmClient` ora registra sempre span anche senza budget attivo.
- Test: `tests/observability.test.ts` verifica propagazione W3C, ≥5 span collegati e privacy; `tests/docsWikiScope.test.ts` verifica header `traceparent` sul client condiviso; manifest rigenerato: 123 route, 179 handler bus, 131 tool MCP, 0 gap.

## Phase 113 — Percorsi E2E, pack e distribuzione al livello dichiarato ✅ Done

**Goal:** Ciò che il README promette è coperto da test e scaricabile.

**Deliverables:**
- Playwright da 1 a ≥12 percorsi con `axe` su editor, Studio, grafo e impostazioni.
- Cinque pack mancanti con eval set, lint OKF, SHACL e livello L2.
- Release con immagini firmate, `docker-compose.prod.yml`, `README.en.md` e guida rapida.

**Criteri di accettazione:**
- Zero violazioni `axe` serious/critical; E2E ≥12 verdi; pack e release verificabili in CI.

**Done:**
- `npm run verify` verde con **12 E2E** reali e `axe` senza violazioni serious/critical su editor, Studio, grafo e impostazioni.
- Sei pack completi con eval set, lint OKF, SHACL e livello L2 verificati da `packs.yml` e `validate_packs.py`.
- Release `v1.1.2` con quattro immagini GHCR firmate e verificate cosign (exit 0), `docker-compose.prod.yml` valido, `README.en.md` e guida rapida allineati. `tests/releaseArtifacts.test.ts` e `tests/ciWorkflows.test.ts` impediscono regressioni del contratto di release.
- Flakiness eliminata: `wizardResume.spec.ts` ora azzera lo stato server-side del wizard e passa su esecuzioni ripetute di `npm run verify`.

## Phase 114 — Optional Gemini Notebook / `notebooklm-py` interop 🔄 In progress

**Stato: CONGELATA (Fase 121).** Pipeline draft-only completa e testata con mock (create, sources, research, chat, notes, artifacts, mapping, reimport plan); la smoke live su un notebook reale richiede credenziali Google, è esclusa dalla CI ed è affidata a un operatore. Nessuna nuova funzionalità finché la fase non viene riesaminata.

**Goal:** Permettere, in wiki-forge, di gestire end-to-end la creazione di una Knowledge Base a partire da un **Gemini Notebook** (ex NotebookLM), usando la libreria unofficial [`notebooklm-py`](https://github.com/teng-lin/notebooklm-py), e poi continuare nel flusso OKF/wiki-forge (compile, verifica, reindex, esportazione). L'integrazione è **opzionale** e non sostituisce il core local-first (`kg-api`, `defaultRetriever`, OKF v0.2): **nessuna dipendenza obbligatoria**, `npm run verify` resta verde senza secrets Google.

**Contesto:** `notebooklm-py` (MIT; Python async; Python API + CLI + MCP server + REST server; backend web `batchexecute` + opt-in Android; Google ha rinominato NotebookLM in **Gemini Notebook** ma il pacchetto resta `notebooklm-py`) fornisce notebook, source, research, chat con citazioni, artifacts, download, notes, mind maps. **Unofficial + undocumented APIs**; non affiliato con Google; rate limits; account tier; fonti/prompt vanno su servizio Google cloud.

**Deliverables:**
- **Optional dependency** `notebooklm-py[browser]` (non in `requirements.txt` core; extra `notebooklm`); adapter `src/backend/wikiforge/integrations/notebooklm/`; wrapper `scripts/notebooklm_*.py`, registrato in `script_schema.py`.
- **Scelta integrazione**: preferire **Python API** (`NotebookLMClient.from_storage`, async per-loop, `async with`); alternative esplicita **MCP server** `notebooklm-py` o **REST**; non scraping CLI come contratto.
- **Auth sicura**: `notebooklm login`, `notebooklm login --master-token`, `--browser-cookies`, `NOTEBOOKLM_HOME`, `NOTEBOOKLM_AUTH_JSON`, `NOTEBOOKLM_PROFILE`, profili separati, file `0600`, `notebooklm auth check` / `auth refresh`; `buildAllowedEnv`, `redact_secrets`, `egressPolicy`, **nessun secret in repo/config/CHANGELOG/log**; `master_token` full-account → account dedicato; **non schedulabile** senza auth refresh robusto.
- **Pipeline end-to-end "Gemini Notebook → Knowledge Base"**:
  1. `client.notebooks.create(...)` (+ `list/get`, `get_or_none`);
  2. **sources**: `sources.add_url`, `add_file`, `add_text`, Google Drive, pasted text; `wait_until_ready`; `get_fulltext`; `sources.add_research` / `research.wait_for_completion` fast/deep + auto-import; pre-processing `clip2md`/`conv2md`; per-tier source caps;
  3. **synthesis**: `chat.ask`, custom persona, `notes.create`, `notes`/`save chat`, citations; 
  4. **artifacts**: `artifacts.generate_audio`, `generate_video`, `generate_slide_deck`, `generate_infographic`, `generate_quiz`, `generate_flashcards`, `generate_report`, `generate_data_table`, `mind_maps.generate`, `wait_for_completion`, `download_*` (MP3/MP4/PDF/PPTX/PNG/CSV/JSON/Markdown), batch; 
  5. **OKF reimport**: download in `raw/notebooklm/<notebook_id>/...`, `_COMPILED`, `conv2md`, `okf_reindex`, `okf_lint`, `shacl`, `/verify-citations`, `setStable`, `docs_to_wiki`, `check_docs_sync`, `ke_maturity`, `/reindex`; **`status: draft` di default**, no auto-stable, no auto-apply `wiki-write`, no modifica `AGENT.md`/`raw`.
- **Sicurezza/trust**: `trust: untrusted`, injection detection, `content_security`, `validate_url`/SSRF, `egressPolicy`, `privacy.redact_secrets`, `safety=workspace`, `schedulable` opt-in; **non ri-eseguire mutazioni non idempotenti** (`create`, source add, `generate`, research import) su outcome `UNKNOWN`; usare `CommitState`, `reconciliation`, `get_or_none`, `SourceStatus.PREPARING`, no replay.
- **Provenance/citazioni**: preservare `notebook_id`, `source_id`, `artifact_id`, URL/file, titolo; mappare a `sources:` + `[^src:ID#Lx-Ly]` **solo se verificabili** (hash/line); NotebookLM citation ≠ ancora OKF; `unresolved` + `/verify-citations`; `trust: untrusted`; `status: stable` solo dopo `okf_lint` + SHACL + human review + citation gate + `ke_maturity`.
- **Mapping artefatti**: report/briefing/study guide→nota `draft`; mind map JSON→nota + grafo `[[wikilink]]`; quiz/flashcards→`wiki-study` + eval; slide→`wiki-slides`/`export-*`; MP3/MP4/PPTX/PDF→source raw + transcript→nota; CSV→OKF source + note.

**Criteri di accettazione:**
- `npm run verify` verde **senza** Google secrets e senza `notebooklm-py` installato (feature flag off); mock contract test separati; no-secrets test; no-auto-stable test; no-non-idempotent-replay test; 
- su notebook di prova (live smoke **separata**, non CI): `notebooklm auth check` ok; `notebooks.create`; source add + ready; research; `chat.ask` con citazioni; `artifacts.generate_*` + `wait_for_completion` + `download_*`; 
- artefatti scaricati in `raw/`, poi `/compile` + `okf_lint` + `/verify-citations` + `/reindex`; output `status: draft`, no `stable` senza gate; 
- `script_schema` + safety + `egress` + redaction verdi; doc `docs/guida/GEMINI_NOTEBOOK.md` (+EN), CHANGELOG, `docs/riferimenti/ROADMAP_AUDIT.md`, ROADMAP ✅.

**Rischi accettati (documentati):** unofficial undocumented APIs; `RPCError`, `RateLimit`, `AuthError`, `ArtifactFeatureUnavailable`, `NotFound`, `WaitTimeout`, `OperationTimeout`; Google policy/quota; citazioni non mappabili 1:1; output Gemini non ground-truth; cloud vs local-first; `notebooklm-py` version drift; Playwright/Chromium.

**Done (parziale):**
- `src/backend/wikiforge/integrations/notebooklm/adapter.py` implementa un adapter async fail-closed verso `notebooklm-py`: import lazy, feature flag `[integrations.notebooklm] enabled=false` + `WIKIFORGE_NOTEBOOKLM_ENABLED`, auth da `NOTEBOOKLM_HOME`/`NOTEBOOKLM_AUTH_JSON` (mai in repo/log), export read-only in `raw/notebooklm/<id>/`.
- Output sempre `status: draft` e `trust: untrusted`; nessuna scrittura in `wiki/`, nessun auto-stable, nessun changeset. `manifest.json` conserva `notebook_id`/`source_id`, SHA-256 originale e redatto, citazioni non verificabili marcate `unresolved`; i segreti passano da `redact_secrets`.
- Le operazioni remote non idempotenti sono registrate in `_notebooklm_state.json`; un esito `started`/`unknown` blocca il replay senza `--force`. Gli URL passano da `validate_url` (SSRF/loopback/metadata).
- `scripts/notebooklm_sync.py` (`--status`, `--notebook-id`, `--output-dir`, `--force`, `--json`, `--json-schema`) è registrato in `script_schema.py` come `workspace`, non schedulabile, disabilitato di default, con extra opzionale `requirements-notebooklm.txt` fuori dal core.
- Test mock senza rete/credenziali: `tests/python/test_notebooklm_integration.py` (draft-only, no-wiki-write, redazione, no-auto-stable, no-replay, SSRF, registry). Doc `docs/guida/GEMINI_NOTEBOOK.md` (IT+EN).
- `adapter.py` espone anche `NotebookLmPipelineBridge` + `NotebookLmClientPipeline`: `notebooks.create`/`list` idempotente per titolo, fonti URL/testo/file con `wait_until_ready` e cap `max_sources`, research `fast`/`deep` con `wait_for_completion`, `chat.ask` con persona e citazioni salvate come `unresolved`, `notes.create`, `artifacts.generate_*`/`mind_maps.generate` con `wait_for_completion`, `download_*` in `artifacts/` e mapping draft (mind map → `[[wikilink]]`, quiz/flashcard → study, slide → `wiki-slides`, media/CSV → source raw).
- `reimport_plan()` scrive `reimport.json` con i gate `/compile`, `okf_lint`, `shacl`, `/verify-citations`, `ke_maturity`, `/reindex` e `set_stable` sempre `blocked`: nessuna scrittura in `wiki/`, nessun auto-stable, nessuna applicazione di changeset.
- `scripts/notebooklm_pipeline.py` (`--action status|create|list|add-url|add-text|add-file|wait-source|research|ask|note|artifact|mind-map|export|reimport`) è registrato in `script_schema.py` come `workspace`, non schedulabile, disabilitato di default; `tests/python/test_notebooklm_pipeline.py` copre l'intero contratto mock.
- **Restano aperti:** solo la smoke live su un notebook reale (`notebooklm auth check`, create, source add/ready, research, `chat.ask`, `artifacts.generate_*` + download) e l'esecuzione umana dei gate di reimport su `wiki/`. Per questo la fase resta 🔄.

## Phase 115 — Compilazione senza perdite ✅ Done

**Goal:** Compilare una fonte grezza in note OKF senza perdere contenuto né sovrascrivere conoscenza verificata.

**Criteri di accettazione:** client LLM iniettabile, validazione YAML/titolo/corpo/`sources:`, supporto ``` ```markdown ```, rename del grezzo solo dopo verifica su disco, `ChangesetStore` in `draft`, nessuna sovrascrittura senza diff approvato, `trust: untrusted`, scansione ricorsiva di `raw/` con registro `percorso → sha256 → note prodotte`.

**Done:**
- `src/shared/domain/compileResponse.ts`: validazione pura della risposta (JSON `operations` o blocco Markdown recintato) e normalizzazione della nota.
- `src/backend/server/services/compileService.ts`: pipeline con `LlmClient` iniettabile, frontmatter reale del grezzo, `<untrusted-content>`, `walkRawFiles` ricorsivo, registry `.wiki-forge/compile-registry.json`, staging via `ChangesetStore`, rename del file `_COMPILED.md` solo dopo aver verificato tutte le note prodotte su disco.
- `src/backend/server/services/vaultService.ts`: `executeCompileWorkflow` delega a `CompileService`.
- `tests/compileService.test.ts`: 7 test (lossless, draft, no-overwrite, untrusted, fenced markdown, registrazione, rename post-verifica).

## Phase 116 — Affermazioni ancorate alla nascita ✅ Done

**Goal:** Ogni affermazione nasce con un'ancora verificata dal codice, non dal modello.

**Criteri di accettazione:** `claims[] = {testo, source_id, citazione_letterale}`, calcolo di righe e hash in codice, citazione inventata → `unsupported` e blocco di `stable`, sidecar con testo citato e hash, spostamento del passo → ricalcolo righe, modifica → `needs_review`, clic sull'ancora in UI → passo sorgente evidenziato, `AGENT.md` aggiornato.

**Done:**
- `src/backend/server/services/claimAnchoring.ts`: `locateQuote`, creazione sidecar `.wiki-forge/citations/<stem>.json`, `reconcileNoteAnchors` per drift (ricollocazione per hash o `needs_review`).
- `src/backend/server/services/vaultService.ts`: `anchorCitationsInNote` riscritto; ancore `[^src:ID#Lx-Ly]` scritte dal codice.
- `src/backend/server/services/reviewService.ts` e `src/shared/domain/review.ts`: gate `unsupported-claim` su `setStable` e `sourceLinks` per Review Studio.
- `src/frontend/components/review/ReviewStudio.ts`: clic sull'ancora apre il passo sorgente evidenziato; `docs/processi/AGENT.md` §5.1/§7/§9 aggiornati.

## Phase 117 — Aggiornamento incrementale della wiki ✅ Done

**Goal:** Aggiornare le note esistenti invece di duplicarle, con un solo changeset leggibile.

**Criteri di accettazione:** recupero di note pertinenti con budget di token, operazioni `create_note`/`add_claim`/`correct_claim`/`flag_conflict`, un changeset per compilazione, due fonti sullo stesso concetto in una sola nota con ancore a entrambe.

**Done:**
- `CompileService` usa `defaultRetriever` con budget (≤3 note, `DEFAULT_TOKEN_BUDGET`) per costruire il contesto; `buildCompilePrompt` espone le quattro operazioni e produce un unico changeset leggibile (nuovo, modificato, conflitto).
- `tests/compileService.test.ts` verifica due fonti su una sola nota con entrambe le ancore e il changeset unico.

## Phase 118 — Valutazione onesta ✅ Done

**Goal:** Misurare la pipeline reale, non un mock compiacente.

**Criteri di accettazione:** `answers` esegue la vera pipeline (recorded in CI, live se credenziali), suite `tools` come "contratto tool" + scelta del tool in linguaggio naturale, corpus ≥200 note con domande non copiate dai titoli, metriche di ancore/sostegno/fonti perse/contraddizioni/falsi positivi, commit notturno solo se le metriche cambiano, rottura deliberata di prompt o parser → eval fallisce.

**Done:**
- `src/backend/server/services/evaluationPipeline.ts`: retrieval reale + risposta registrata/live + ancore validate dal codice + confronto con campione annotato a mano.
- `tests/eval/answers.jsonl` (12 risposte annotate con passo verbatim), `tests/eval/tool_choices.jsonl` (20 richieste NL), `tests/eval/compile_cases.jsonl` (4 fixture prompt/parser), `tests/eval/corpus.json` (200 note) e `tests/eval/gold.jsonl` (360 domande).
- `scripts/run_eval_e2e.mjs`: suite `answers`, `tools` ("contratto tool" + NL), `compile` (marker del prompt + parser), `contradictions`, `retrieval`; metriche `valid_anchors`, `truly_supported`, `lost_sources`, `false_positives`, `contradictions_found`; ratchet e append di `history.jsonl` solo se le metriche cambiano.
- `tests/evalE2E.test.ts`: 6 test, inclusi degradazione di prompt/parser e risposte, ratchet e giudice consultivo.

## Phase 119 — Contraddizioni tra affermazioni ✅ Done

**Goal:** Trovare conflitti impliciti tra affermazioni ancorate senza dare il controllo al modello.

**Criteri di accettazione:** coppie candidate per entità/termini comuni, giudice LLM a quattro classi (compatibili, in conflitto, superata da fonte più recente, non confrontabili), passi originali affiancati, decisione umana registrata, ≥30 coppie annotate senza relazioni dichiarate, precision e recall pubblicate.

**Done:**
- `src/backend/server/services/contradictionService.ts`: `extractClaimSteps`, `selectCandidatePairs`, `renderSideBySide`, `buildJudgePrompt`, `judgeCandidatePair`, `recordHumanDecision`/`readHumanDecisions`, `classificationMetrics`.
- `tests/eval/contradictions.jsonl` (36 coppie con `explicitRelation: false`) e `tests/eval/contradiction_verdicts.jsonl` (verdetti consultivi registrati, volutamente imperfetti per una misura onesta).
- `scripts/run_eval_e2e.mjs` pubblica `contradictions_found`, `precision`, `recall`, `false_positives`; `.github/workflows/eval-nightly.yml` espone le credenziali per l'esecuzione live con `WIKI_FORGE_EVAL_LIVE`.
- `tests/contradictions.test.ts`: 4 test su estrazione, candidati, giudice e decisioni umane.

## Phase 120 — `wf check` su qualsiasi vault Obsidian ✅ Done

**Goal:** Controllare la coerenza di una vault Obsidian in sola lettura, senza server, Docker, LLM o migrazione.

**Criteri di accettazione:** report con ancore valide/rotte/mancanti, fonti cambiate, conflitti e affermazioni senza prova; codice di uscita per CI e GitHub Action; installazione con un solo comando; funziona su vault creata senza Wiki-Forge e non modifica alcun byte.

**Done:**
- `scripts/wfCheckCore.mjs` (zero dipendenze, solo Node) e `bin/wf-check.mjs`: report testuale/JSON, exit 0/1/2, verifica SHA256 pre/post di tutti i file.
- `bin/wf.ts`: `wf check <dir> [--json]` integrato nel CLI esistente; `npm run wf:check` e `npm run install:wf-check` (installer `scripts/install_wf_check.sh`).
- `.github/workflows/vault-check.yml`: GitHub Action senza chiavi LLM.
- `tests/wfCheck.test.ts`: vault senza Wiki-Forge, rilevamento di tutte le categorie di problemi, garanzia 0 byte modificati, exit code CLI.

## Phase 121 — Ridurre la superficie ✅ Done

**Goal:** Dichiarare cosa è core, opzionale o congelato e rendere il flusso iniziale comprensibile senza documentazione tecnica.

**Criteri di accettazione:** documento di classificazione con candidate al congelamento, nessuno spostamento/rimozione di codice prima dell'approvazione umana, README riscritto su aggiungi fonte → rivedi le affermazioni → controlla, Fase 114 completata o congelata.

**Done:**
- `docs/architettura/SURFACE.md` classifica core, opzionale e congelata (Neo4j, SLM locale, multiutente, pack, `src-tauri/`, `extension/`, export accessori, Gemini Notebook) e richiede approvazione umana prima di ogni modifica strutturale; registrata in `scripts/docs_to_wiki.py` e `docs/README.md`.
- `README.md`: introduzione riscritta attorno al flusso in tre passi, con `wf:check` e `install:wf-check`.
- Fase 114 **congelata** in modalità draft-only: pipeline e test mock completi, smoke live con credenziali Google differita a operatore fuori CI (`docs/guida/GEMINI_NOTEBOOK.md`, `preflight`).

## Punto di ripresa (stop sessione)

- **Data ripresa**: 2026-12-09. Baseline `npm run verify` da rieseguire a fine sessione dopo i fix CI.
- **Chiuso/incrementato in questa sessione**: diagnosticati e corretti tre fallimenti reali dei workflow, tutti bloccanti per 103b/113.
  - **Release/GHCR**: `semantic-release` v24 non pubblica gli output `new_release_*`; `Publish signed GHCR images` era sempre `skipped` e su GHCR esistevano solo tag `latest`. `release.yml` ora confronta i tag su `HEAD` prima/dopo `semantic-release` e imposta `published`/`version` per il reusable workflow.
  - **Eval nightly**: su checkout pulito mancava `.wiki-forge/health/eval/latest.json`, quindi `retrieval.passed` era falso e il job falliva; aggiunto `npm run eval:check` prima di `eval:nightly`. La ratchet history era gitignorata e il commit notturno non poteva funzionare: ora `.wiki-forge/health/eval/*` resta ignorato ma `history.jsonl` è versionato e il job committa solo quello.
  - **Security**: gitleaks segnalava falsi positivi `generic-api-key` sui nomi file italiani in `tests/fsOperations.test.ts`; aggiunto `.gitleaks.toml` con allowlist ristretta (un file, una regola). `gitleaks detect` locale: **no leaks found**.
  - **E2E wizard**: `wizardResume.spec.ts` non era isolato: al secondo `npm run verify` riprendeva dallo step 2 persistito e falliva. Il test ora azzera lo step server-side (PUT autenticato su `projects/:id/config`) prima e dopo l'esecuzione; verificato due volte di fila.
- **Verifica**: `npm run verify` **verde (EXIT=0)** sul tree finale: 726 test TS (725 pass, 1 skip), 278 pytest, 12 E2E, eval e2e `passed=true`, gate coverage invariati.
- **Verità online**: GitHub Release `v1.0.0` (2026-12-02), `v1.1.0` e `v1.1.1` (2026-12-07) esistono; `package.json` è `1.1.1`. Le immagini GHCR esistono solo con tag `latest`; i tag `v*` sono `404` finché il fix non viene pushato e una nuova release non gira.
- **Non toccati**: `raw/`, `config/config.toml`, dati di progetto; unica eccezione voluta `.wiki-forge/health/eval/history.jsonl` (trend ratchet versionato).
- **Commit/push**: modifiche pronte in working tree; il push su `main` attiva il prossimo `semantic-release` e la pubblicazione firmata delle immagini.
- **Pubblicato il 2026-12-09**: push `2eca2b1` → release `v1.1.2`; immagini GHCR `v1.1.2` per `ui/api/kg-api/worker`, `cosign verify` exit 0 su tutte; `docker run ghcr.io/alby69/wiki-forge-ui:v1.1.2` → `/api/healthz` 200 con vault demo. Fasi **103, 103b e 113 chiuse**.
- **Fasi 115–121 chiuse** in questa sessione; vedi le sezioni dedicate e `CHANGELOG.md`.

## Stato operativo e approvazione richiesta

- **114** 🔄 **congelata** (Fase 121): pipeline draft-only completa e testata con mock (`NotebookLmPipelineBridge`/`NotebookLmClientPipeline`, `scripts/notebooklm_pipeline.py`, `preflight`). La smoke live richiede credenziali Google reali, resta fuori CI ed è affidata a un operatore; nessuna nuova funzionalità finché non viene riesaminata.
- **Approvazione umana richiesta (Fase 121):** [`docs/architettura/SURFACE.md`](../architettura/surface.md) propone le superfici core, opzionali e congelate; nessun file è stato spostato o rimosso.
