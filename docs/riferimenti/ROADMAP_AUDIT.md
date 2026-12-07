# Audit di veridicità della ROADMAP (fasi 90–104)

Generato dalla Fase 105. Ogni deliverable e criterio di accettazione delle fasi 90–104 è associato a una prova concreta nel codice, nei test o nella documentazione. Dove la prova è parziale la fase è stata riportata a 🔄 e il residuo è tracciato in una sotto-fase `NNb`.

| Fase | Deliverable / criterio | Prova | Esito |
|---|---|---|---|
| 90 | Backfill funzionalità v4.x | `README.md`, `docs/architettura/ARCHITECTURE.md`, `docs/riferimenti/REPO_METADATA.md` | ✅ |
| 90 | Metriche generate dal manifest | `scripts/gen_doc_metrics.py`, `<!-- metrics -->` in README, ROADMAP e ARCHITECTURE | ✅ |
| 90 | Gate discrepanze numeriche | `scripts/check_docs_sync.py`, `tests/python/test_gen_doc_metrics.py`, `tests/python/test_check_docs_sync.py` | ✅ |
| 90 | Stato componenti sperimentali | `README.md` (`src-tauri/`, `extension/`) | ✅ |
| 90 | Stati ROADMAP coerenti | `scripts/check_roadmap.py`, `tests/python/test_check_roadmap.py` | ✅ |
| 91 | `ci.yml` con `npm run verify` | `.github/workflows/ci.yml` (Node 22, Python 3.11/3.12) | ✅ |
| 91 | Job Playwright separato | `.github/workflows/test.yml`, `playwright.config.ts` | ✅ |
| 91 | Gate copertura TS/Python | `scripts/check_ts_coverage.mjs`, `package.json` (`test:coverage`, `test:coverage:semantics`) | ✅ |
| 91 | CodeQL, audit, gitleaks, SBOM, hadolint, Trivy | `.github/workflows/security.yml`, `security/` SBOM, badge README | ✅ |
| 91 | CODEOWNERS, SECURITY.md, template | `.github/CODEOWNERS`, `SECURITY.md`, `.github/ISSUE_TEMPLATE/`, `PULL_REQUEST_TEMPLATE.md` | ✅ |
| 91 | Percorsi E2E completi | Solo smoke E2E; estensione a ≥12 percorsi | 🔄 Fase 113 |
| 92 | `--status` in entrypoint | `entrypoint.sh`, `scripts/migrate_state_roots.py --status` | ✅ |
| 92 | Rimozione fallback `.wikiforge/` | Nessun uso funzionale in `src/`, `bin/`, `scripts/`; solo migrazione | ✅ |
| 92 | Test migrazione e rollback | `tests/python/test_state_root_migration.py` (SHA256 pre/post) | ✅ |
| 92 | Documentazione senza vecchia radice | `README.md` dichiara solo migrazione esplicita | ✅ |
| 93 | OpenAPI FastAPI generato | `scripts/export_python_openapi.py`, `src/shared/api/generated/python.openapi.json` | ✅ |
| 93 | Client TS tipizzato | `scripts/gen_python_api_client.mjs`, `src/shared/api/generated/pythonClient.generated.ts` | ✅ |
| 93 | Proxy grafo con tipi generati | `src/backend/server/routes/graphRoutes.ts` | ✅ |
| 93 | Frame SSE e JSON-lines tipizzati | `src/shared/api/streams.ts`, `tests/python/test_hybrid_retriever.py`, `tests/reasoningStream.test.ts` | ✅ |
| 93 | Gate `python-contract:check` | `package.json`, `.github/workflows/ci.yml`, `tests/pythonApiContract.test.ts` | ✅ |
| 93 | Nessuno spawn/fetch Python fuori dal client | Spawn residui in LLM locale, ingestion e use-case runner | 🔄 Fase 93b |
| 94 | 50 domande d'oro IT/EN | `tests/eval/run_eval.py`, `tests/eval/questions.*.json` | ✅ |
| 94 | Metriche recall@5, MRR, citazioni, abstention | `.wiki-forge/health/eval/latest.json` | ✅ |
| 94 | BM25 incrementale e embeddings off | `src/backend/wikiforge/retrieval/`, `[retrieval.embeddings].enabled=false` | ✅ |
| 94 | RRF + espansione grafo + fallback | `src/backend/wikiforge/retrieval/`, `tests/retrievalPort.test.ts` | ✅ |
| 94 | Gate `eval:check` | `package.json`, `.github/workflows/ci.yml` | ✅ |
| 95 | Ancore OKF e parser | `src/shared/domain/citations.ts`, `docs/standard/OKF_EXTENSIONS.md` | ✅ |
| 95 | Gate L4/stable | `recordHumanVerification`, `setStable`, `applyVerification` | ✅ |
| 95 | `/verify-citations` e Review Studio | `knowledgeService.ts`, UI Review Studio | ✅ |
| 95 | Export PROV-O | `src/backend/wikiforge/semantics/prov_exporter.py`, `scripts/export_prov.py` | ✅ |
| 95 | Test citazioni e PROV | `tests/citations.test.ts`, `tests/python/test_prov_exporter.py` | ✅ |
| 96 | `trust: untrusted` e detector | `src/shared/domain/contentSecurity.ts`, `src/backend/wikiforge/security/content_security.py`, `clip2md.py` | ⚠️ Parziale: non per upload/conversioni generiche → Fase 96b |
| 96 | Redazione segreti | `LlmClient.buildUserContentWithContext` | ⚠️ Parziale: interruttore Admin assente → Fase 96b |
| 96 | Punteggio rischio changeset | `src/backend/server/changesetStore.ts` | ⚠️ Parziale: nuovi domini non considerati → Fase 96b |
| 96 | Allowlist egress e blocco SSRF | `clip2md.py` | ⚠️ Parziale: non generale a LLM/script → Fase 96b |
| 96 | Suite injection ≥20 payload | `tests/security/injection/payloads.json` (20), `detector.test.ts` (asserzione ≥20) | ✅ |
| 96 | Payload neutralizzati/revisione | Detector test | ⚠️ Parziale: manca end-to-end → Fase 96b |
| 97 | Metriche LLM e log senza prompt | `llmObservability.ts`, `llmClientWrapper.ts` | ⚠️ Parziale: `completeStream()` non instrumentato → Fase 97b |
| 97 | `[llm.budget]` e hard limit | `llmClientWrapper.ts`, `config_schema.py`, `config.toml` | ⚠️ Parziale: test hard-limit mancanti → Fase 97b |
| 97 | `/api/metrics` | `llmObservability.ts`, route metrics | ✅ |
| 97 | Span OTel e pannello Uso IA | Assenti | 🔄 Fase 97b |
| 98 | Merge a tre vie, niente CRDT | `src/shared/domain/threeWayMerge.ts`, `tests/threeWayMerge.test.ts` | ✅ |
| 98 | SQLite WAL opzionale | `src/backend/server/state/sqliteStore.ts`, `tests/sqliteStateStore.test.ts` | ✅ |
| 98 | ACL per cartella/nota | `src/backend/server/auth/aclFile.ts`, `tests/aclFile.test.ts` | ✅ |
| 98 | Presenza e lock SSE | `src/backend/server/presenceHub.ts`, `tests/presenceHub.test.ts` | ✅ |
| 98 | Feed attività | `src/backend/server/activityFeed.ts`, `src/frontend/components/collab/CollaborationPanel.ts` | ✅ |
| 98 | UI conflitti, coda revisioni, notifiche | `src/shared/domain/conflictBlocks.ts`, `src/frontend/components/collab/CollaborationPanel.ts`, `tests/e2e/collaborationConflict.spec.ts` | ✅ |
| 99 | Import BibTeX/CSL-JSON | `scripts/import_bibliography.py`, test associati | ✅ |
| 99 | Export statico stable | `scripts/export_static_site.py`, test associati | ✅ |
| 99 | Template print | `templates/print/thesis.latex` | ✅ |
| 99 | Zotero, CSL PDF, DOCX, ricerca/grafo statico, Obsidian | `scripts/bibliography.py`, `import_bibliography`, `generate_thesis`, `export_thesis_pdf`, `export_docx`, `export_static_site`, `templates/print/csl/apa.csl`, test Python | ✅ Fase 99 + 99b completata |
| 100 | `compliance-iso` | `packs/compliance-iso/`, `scripts/pack_manager.py` | ✅ |
| 100 | Altri cinque pack | Assenti | 🔄 Fase 100b |
| 100 | `wf pack` e voce wizard | Non dimostrati | 🔄 Fase 100b |
| 101 | Stato wizard lato server | `procedures/wizard_state.json`, `wizard.py` | ✅ |
| 101 | axe, i18n CI, budget UI, ripresa UI | Assenti | 🔄 Fase 101b |
| 102 | Generatore vault 1k/10k/50k | `scripts/gen_bench_vault.py` | ✅ |
| 102 | `npm run bench` | `scripts/bench.mjs`, `package.json` (`npm run bench`) | ✅ Fase 102b completata |
| 102 | Benchmark reali, `PERFORMANCE.md`, virtualizzazione/backpressure | `scripts/bench.mjs`, `docs/riferimenti/PERFORMANCE.md`, `treePagination.ts`, `graphRendering.ts`, `GraphEventHub`, test dedicati | ✅ |
| 103 | CONTRIBUTING, CoC, CITATION | `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `CITATION.cff` | ✅ |
| 103 | GHCR, cosign, compose prod, release v4.2.0, README.en | `docker-compose.prod.yml`, `Dockerfile.ui/.api/.kg-api/.worker`, `docker-publish.yml`, `release.yml`, `.releaserc.json`, `README.en.md`, CHANGELOG `4.2.0`, procedura di recupero `v4.2.0` | 🔄 Preparato in locale; pubblicazione `v4.2.0`, GHCR `ui/api/kg-api/worker`+cosign in attesa di autorizzazione (103b) |
| 103 | Decisione `src-tauri/`/`extension/` | `README.md` (sperimentali) | ✅ |
| 104 | `MANIFEST_GAPS.md` generato | `scripts/gen_manifest_gaps.mjs`, `docs/riferimenti/MANIFEST_GAPS.md` | ✅ |
| 104 | Soglia gap decrescente | `GAP_THRESHOLD = 10` in `gen_command_manifest.mjs` | ⚠️ Parziale: meccanismo non decrescente automaticamente |
| 104 | Case dedicato comandi richiesti | `knowledgeService.ts`, `slashCommands.ts`, `capabilities.ts`, manifest 0 gap | ✅ |
| 104 | Nessun comando "non implementato" | Ricerca nei percorsi catalogati: nessuna occorrenza | ✅ |
| 113 | E2E ≥12 percorsi e `axe` zero serious/critical | `tests/e2e/*.spec.ts`, gate Playwright in `npm run verify`, `tests/releaseArtifacts.test.ts` | 🔄 Verificati; release firmata in 103b |
| 113 | Pack di dominio completi | `packs/*` (6), `scripts/validate_packs.py`, `packs.yml` | ✅ |
| 113 | Release `v4.2.0`, immagini firmate, compose/README.en | `docker-compose.prod.yml`, workflow release/GHCR, `README.en.md` | 🔄 Pubblicazione autorizzata in 103b |
| 114 | Adapter opzionale fail-closed e script registrato | `src/backend/wikiforge/integrations/notebooklm/`, `scripts/notebooklm_sync.py`, `script_schema.py`, `tests/python/test_notebooklm_integration.py` | ✅ Read-only draft/untrusted, mock test, doc |
| 114 | Pipeline end-to-end draft-only | `src/backend/wikiforge/integrations/notebooklm/adapter.py` (`NotebookLmClientPipeline`, `NotebookLmPipelineBridge`), `scripts/notebooklm_pipeline.py`, `tests/python/test_notebooklm_pipeline.py` | ✅ `notebooks.create/list`, sources URL/testo/file + `wait_until_ready` + cap, research fast/deep, `chat.ask` con citazioni `unresolved`, `notes.create`, artifacts/download + mapping (mind map `[[wikilink]]`, quiz/flashcard/slide/media/CSV), `reimport.json` con `set_stable` bloccato |
| 114 | Smoke live su notebook reale | Non eseguita: richiede credenziali Google reali ed è esclusa dalla CI | ⬜ Residuo live dichiarato |

## Riepilogo

- Fasi confermate ✅: 90, 91, 94, 95, 102, 104.
- Fasi con residui documentati e riportate a 🔄: 93, 96, 97, 98, 99, 100, 101, 103, 113, 114.
- Fase 103: preparazione locale completa (comunità, packaging verificabile, riallineamento `v4.2.0`, recupero release); resta pubblicazione autorizzata tracciata in 103b.
- Fase 113: percorsi E2E e pack verificati; resta la release firmata della Fase 103b.
- Fase 114: adapter read-only opzionale e safety test completati; pipeline draft-only completa (create/sources/research/chat/notes/artifacts/reimport plan) con test mock. Resta solo la smoke live su notebook reale, esclusa dalla CI perché richiede credenziali Google.
- Le discrepanze R1–R7 della specifica v2 sono state riconciliate: dashboard e sezioni ora concordano, il blocco duplicato della Fase 95 è stato rimosso, i numeri sono generati dal manifest, la suite injection ha un'asserzione ≥20 payload e le sotto-fasi elencano i residui reali.
