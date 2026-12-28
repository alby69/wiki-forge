---
type: Reference
title: "1.2.0 (2026-12-28)"
description: "Release di distribuzione Fase 103 / 103b: packaging verificabile e"
resource: docs/riferimenti/CHANGELOG.md
tags: [scope/docs, layer/generated, area/riferimenti, lang/en]
status: stable
generated:
  by: process:docs-to-wiki
  at: "2026-11-26T00:00:00Z"
sources:
  - id: source-docs-riferimenti-changelog-md
    resource: docs/riferimenti/CHANGELOG.md
    title: "1.2.0 (2026-12-28)"
    author: human:alby69
---
# [1.2.0](https://github.com/alby69/wiki-forge/compare/v1.1.2...v1.2.0) (2026-12-28)


### Bug Fixes

* parse Compose services in Windows launcher ([3e0582f](https://github.com/alby69/wiki-forge/commit/3e0582f9ff80ecabbf41293141ca8a2a95475db7))
* preserve LF line endings for shell scripts ([e144125](https://github.com/alby69/wiki-forge/commit/e1441256f1df8d1d17f882a3246a5a52029d5c79))
* restore CI eval regression check and align E2E compile mocks (phase 123) ([94b3ff0](https://github.com/alby69/wiki-forge/commit/94b3ff09fdecc3d896a840d75ac30fc6d4abd76f))
* wait for services during startup ([922f10c](https://github.com/alby69/wiki-forge/commit/922f10c05491b00525039e11834f26db9e2c25b3))


### Features

* implement phases 115-121 of 'conoscenza verificabile' roadmap ([4b25f91](https://github.com/alby69/wiki-forge/commit/4b25f911c7c36ea623e41364c2832db9b22e1365))
* implement phases 115-121 of 'conoscenza verificabile' roadmap ([0cf8ce2](https://github.com/alby69/wiki-forge/commit/0cf8ce2b5bc0b7b6675c0e5f019599bce7f88aff))
* **notebooklm:** add offline preflight and manual setup checklist ([5e9c2d0](https://github.com/alby69/wiki-forge/commit/5e9c2d0340152da1e20da8b0acb2f415815dbf50))

## [Unreleased] — Fasi 115–121 (conoscenza verificabile)

### Features

* **compile:** `CompileService` con client LLM iniettabile, validazione JSON/`markdown` recintato, frontmatter reale del grezzo e `trust: untrusted`, staging in `status: draft` via `ChangesetStore`, registry ricorsivo e rename solo dopo verifica delle note su disco (Fase 115).
* **citations:** ancore `[^src:ID#Lx-Ly]` calcolate dal codice da `citazione_letterale`, sidecar con testo citato e hash, ricollocazione per drift o `needs_review`, gate `unsupported-claim` su `setStable`, clic sull'ancora → passo sorgente in Review Studio (Fase 116).
* **incremental:** contesto budget-limited dal retriever e operazioni `create_note`/`add_claim`/`correct_claim`/`flag_conflict` in un unico changeset leggibile (Fase 117).
* **eval:** pipeline `answers` reale (recorded in CI, live con credenziali), "contratto tool" + scelta del tool in linguaggio naturale, contratto del prompt/parser di compilazione, metriche di ancore/sostegno/fonti perse/falsi positivi e commit notturno solo su variazione (Fase 118).
* **contradictions:** coppie candidate, giudice a quattro classi, passi affiancati, decisione umana append-only, 36 coppie annotate e precision/recall pubblicati (Fase 119).
* **wf check:** `wf check <cartella>` / `bin/wf-check.mjs` in sola lettura senza server, Docker, LLM o migrazione; installazione in un comando, GitHub Action, garanzia 0 byte modificati (Fase 120).
* **superficie:** `docs/architettura/SURFACE.md` (core/opzionale/congelata, approvazione umana prima di spostare codice), README riscritto sul flusso aggiungi fonte → rivedi le affermazioni → controlla, Fase 114 congelata draft-only (Fase 121).

## [1.1.2](https://github.com/alby69/wiki-forge/compare/v1.1.1...v1.1.2) (2026-12-09)


### Bug Fixes

* **ci:** unblock signed release images and nightly gates ([2eca2b1](https://github.com/alby69/wiki-forge/commit/2eca2b1e5ebeb6322560b7e530dd278bdf4575fd))

## [1.1.1](https://github.com/alby69/wiki-forge/compare/v1.1.0...v1.1.1) (2026-12-07)


### Bug Fixes

* **docs:** regenerate projections after 1.1.0 release ([46d2b27](https://github.com/alby69/wiki-forge/commit/46d2b27292cb7237304399f8ac732ef433e1df10))

# [1.1.0](https://github.com/alby69/wiki-forge/compare/v1.0.0...v1.1.0) (2026-12-07)


### Features

* **notebooklm:** add optional draft-only Gemini Notebook pipeline ([1a84c97](https://github.com/alby69/wiki-forge/commit/1a84c97e27c9422a5d6e6046c845926588c7b5fd))

# 4.2.0 (2026-12-03)

Release di distribuzione **Fase 103 / 103b**: packaging verificabile e
documentazione per la comunità. La linea di versione torna a `4.2.0`; il tag
`v1.0.0` generato dal primo run di `semantic-release` sull'intera storia non
rappresenta una release di prodotto e richiede una procedura di recupero
documentata nella ROADMAP. Preparazione locale completa; pubblicazione
(tag `v4.2.0`, GitHub Release, GHCR, firme cosign) da autorizzare esplicitamente.

### Features

* **release:** immagini GHCR `wiki-forge-ui`, `wiki-forge-api`, `wiki-forge-kg-api`, `wiki-forge-worker` firmate con cosign + `docker-compose.prod.yml` di produzione con vault demo (`admin` / `wiki-forge-demo`).
* **release:** workflow `semantic-release` + GHCR/cosign e procedura di recupero per `v4.2.0`.
* **docs:** `README.en.md`, guida "Prova in 5 minuti", screenshot aggiornati, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `CITATION.cff`, `LICENSE` (MIT).

### Bug Fixes

* **release:** riallineamento `package.json`, `package-lock.json`, `CITATION.cff`, `SECURITY.md` e top CHANGELOG a `4.2.0`.
* **docker:** immagini non-root e entrypoint verificati per `ui`, `api`, `kg-api`, `worker`.

### Performance

* **perf:** risoluzione wikilink indicizzata (`src/shared/domain/linkIndex.ts`) usata da backlink, grafo e `/audit`; sul vault 10k indexing 19.5s→2.4s, graphDto 11.2s→0.12s, audit 11.1s→0.10s (`tests/backlinkIndex.test.ts`).

### Integrations

* **notebooklm:** adapter opzionale fail-closed per Gemini Notebook (`notebooklm-py`) con export read-only `draft`/`untrusted` in `raw/notebooklm/`, redazione segreti, blocco replay non idempotente, SSRF guard, script non schedulabile e mock contract test; feature flag off di default.
* **notebooklm:** pipeline end-to-end opzionale `scripts/notebooklm_pipeline.py` — `notebooks.create`/`list` idempotente, fonti URL/testo/file con cap `max_sources`, research fast/deep, `chat.ask` con citazioni `unresolved`, `notes.create`, artefatti (`audio`, `video`, `slide_deck`, `infographic`, `quiz`, `flashcards`, `report`, `data_table`, `mind_map`) con download e mapping draft, e piano di reimport che lascia `set_stable` bloccato. Nessuna scrittura in `wiki/`, nessun auto-stable; test mock senza rete/credenziali (`tests/python/test_notebooklm_pipeline.py`).

# 1.0.0 (2026-12-02)


### Bug Fixes

* add OKF v0.2 frontmatter to wiki/competency_questions.md ([794af1d](https://github.com/alby69/wiki-forge/commit/794af1d5a7df540eb40d71090a473670c378aacf))
* **agent:** ripristina le stringhe con doppia codifica (emoji/caratteri) in agentServer.ts ([8a1c953](https://github.com/alby69/wiki-forge/commit/8a1c953beab1736fe9666aa09cb7f8d05083844d))
* **architecture:** harden runtime contracts and docs sync ([696069c](https://github.com/alby69/wiki-forge/commit/696069c9d87314f922b7949b30b0140c82aa23af))
* **audit:** 35 note invece di 28, link e frontmatter corretti ([1e92b8e](https://github.com/alby69/wiki-forge/commit/1e92b8ee91b2d8c49928b09d59487f37e3609049))
* **auth:** close graph proxy bypass with constant-time token check (B4) ([d5c1174](https://github.com/alby69/wiki-forge/commit/d5c1174358eaf07e41577980cd3bdd5570f6e5c3))
* **chat:** ricarica il vault dopo ogni risposta dell'agente ([627930c](https://github.com/alby69/wiki-forge/commit/627930cf4be6b45146d090b71994c41d28231b13))
* **ci:** fix f-string backslash syntax compatibility issue for Python 3.11 ([07b0b09](https://github.com/alby69/wiki-forge/commit/07b0b09604b7311b99ccf07a7800fe0e65fb3388))
* **ci:** npm audit critical + verify green ([a6806c2](https://github.com/alby69/wiki-forge/commit/a6806c2f0843c243533a55a8e47844b029ec1949))
* **ci:** treat preserved user notes as non-drift ([bc81823](https://github.com/alby69/wiki-forge/commit/bc81823a361a089dbe23bdfb96e8dc57efa98139))
* **compile:** timeout piu alto, niente note duplicate, reindex OKF ([4cd1a2f](https://github.com/alby69/wiki-forge/commit/4cd1a2fa2028bc691f11bb1526d34e513fab4ee5))
* **docker:** installa pandoc nell'immagine UI/API ([55b780e](https://github.com/alby69/wiki-forge/commit/55b780ee06e417a0464fe6c6ac7c2cac5f4ddba4))
* **docker:** make startup reliable and configurable ([ad11fab](https://github.com/alby69/wiki-forge/commit/ad11fab1394028c0910ac6322eeea94bd17a9557))
* **docs:** harden state boundary and verification gates ([dee8af0](https://github.com/alby69/wiki-forge/commit/dee8af09e5a62596d852d3ff9c8cfa2d0b355ce2))
* **docs:** regenerate the wikiforge wiki projection from docs/ ([40f8e61](https://github.com/alby69/wiki-forge/commit/40f8e610b2a6487dcb45ffdf9cd607b7089f3207))
* **editor:** i pulsanti dell'header vanno a capo nel pannello stretto ([22e59be](https://github.com/alby69/wiki-forge/commit/22e59bed316953cdde49236d606a4b68a766c0a6))
* **editor:** preserve OKF frontmatter on note save ([5e41e1e](https://github.com/alby69/wiki-forge/commit/5e41e1e2ec37e4a56a329c5f31f773c46f0ab3ac))
* **editor:** restore vertical and horizontal scrollbars in Milkdown editor ([6b56f84](https://github.com/alby69/wiki-forge/commit/6b56f84cbddd15956bff0cc257b96e1d832dc96c))
* fail closed on airgapped LLM provider ([e10dc64](https://github.com/alby69/wiki-forge/commit/e10dc64838a109790171520d91ee40b276766411))
* frontmatter OKF in wiki/versions/README.md ([0ff1abc](https://github.com/alby69/wiki-forge/commit/0ff1abcfc5dd61aa56d2929e7192bfb4cfcf86b8))
* generate docs_book before check in verify ([dd08699](https://github.com/alby69/wiki-forge/commit/dd086993611da3f00ff32d7a36e8b7cf136bab48))
* **gguf:** keep base64 chunks below gateway body limit ([d21698a](https://github.com/alby69/wiki-forge/commit/d21698a665bb50dabea974f7470337c44188b18c))
* **graph:** esclude i file strutturali index.md e log.md dal grafo ([691aa6e](https://github.com/alby69/wiki-forge/commit/691aa6efd4ac833a89aa5941867cbdc3f247b662))
* **graph:** mount force-graph via factory double-call ForceGraph()(el) ([46058a8](https://github.com/alby69/wiki-forge/commit/46058a8d1d0160e23cace6ed83570dc0f18dd96e))
* **graph:** robust init (rAF/size fallback), clickable nodes, fatal error overlay ([9e50c1a](https://github.com/alby69/wiki-forge/commit/9e50c1a15dc54be8d9492e8bf0498f254b8114bb))
* **header:** keep the overflow button visible when toolbar is full ([9269f27](https://github.com/alby69/wiki-forge/commit/9269f275aa042f1db3feefcc6fad81b9fac54391))
* **header:** remove duplicated action list from the overflow menu ([077210d](https://github.com/alby69/wiki-forge/commit/077210dc5a4032c91d1cf684c7c4723aad3c12b9))
* **header:** wrap actions to a second row instead of scrolling ([8004d46](https://github.com/alby69/wiki-forge/commit/8004d4670faaa165291106ae5ce7a44a1db16c31))
* **health:** count real CQ gaps so the L4 gate cannot falsely pass (A0) ([2388551](https://github.com/alby69/wiki-forge/commit/23885511b438013e0433f3739306904a05319a19))
* ignore PYSEC-2026-2447 in pip-audit (no fix available) ([7969051](https://github.com/alby69/wiki-forge/commit/7969051f4ef758295e5a481e20294ba05057dd9a))
* **kg:** ensure standard Turtle output by default for SHACL validation CI compatibility ([85c58f2](https://github.com/alby69/wiki-forge/commit/85c58f2380d94b042fcc62573fd72adb68d03d10))
* OKF lint (type + index.md) ([d0573fe](https://github.com/alby69/wiki-forge/commit/d0573fec3ba4ca5a064bf475aaf6ef791926f7bd))
* **okf:** add YAML frontmatter to chapter 2 and 4 ([5e00c75](https://github.com/alby69/wiki-forge/commit/5e00c750a3704f11967cdb98d538df255ba81f12))
* **okf:** auto-detect project wiki and target single files in migrate_to_okf ([e64488e](https://github.com/alby69/wiki-forge/commit/e64488e1a46c3d87452c38f846cc5f3a87c67b67))
* **okf:** derive trust tier from verified actors in MCP server, stats and badge ([60fda9e](https://github.com/alby69/wiki-forge/commit/60fda9e7dd35fe76e50a11ea129e2ec50d3fa9ed))
* **okf:** keep renamed documents valid for the linter ([74c8acc](https://github.com/alby69/wiki-forge/commit/74c8acc17d36bfe1f9206b3d4e94649aa3a7e19e))
* prioritize scoped project in resolve_dir candidates ([5adc801](https://github.com/alby69/wiki-forge/commit/5adc801e30b4733414585aa6461473ddca0c11b6))
* resolve SHACL validation violations for subfolder notes and link targets ([54c5665](https://github.com/alby69/wiki-forge/commit/54c56658f2fea6a451264fdf2859408b686f5d68))
* **review:** use a distinct icon for the Review Studio ([027c6a0](https://github.com/alby69/wiki-forge/commit/027c6a0de942d37dbeb6105e13513df807142543))
* **roadmap:** harden post-23/23 audit gaps ([eb32029](https://github.com/alby69/wiki-forge/commit/eb32029c714c5aa8487cb2608059282a81a1f8e0))
* **scratchpad:** ogni /note crea una voce separata ([0e3ced0](https://github.com/alby69/wiki-forge/commit/0e3ced01b4f2507846b09b7dc850a630c3bec15d))
* **scripts:** resolve wiki/raw/output paths for multi-project layout ([6939af2](https://github.com/alby69/wiki-forge/commit/6939af2d75cb3a67e67996b352f6545205472aff))
* **semantics:** resolve repo root in sys.path for direct CLI script execution ([a0b4316](https://github.com/alby69/wiki-forge/commit/a0b43160fba2ec2b37480433464e2345dda131c2))
* **server:** return 404 for unmatched API routes and surface KE errors ([6e6fdf5](https://github.com/alby69/wiki-forge/commit/6e6fdf5c5f0de98ca23cff8672bd3f419e57f99e)), closes [#ke-usecase-list](https://github.com/alby69/wiki-forge/issues/ke-usecase-list)
* skip flaky MarkdownEditor toolbar jsdom test ([5f5c816](https://github.com/alby69/wiki-forge/commit/5f5c8168ee9f407cb756cb4e8f344d1258674237))
* **stats:** ignora i wikilink nel codice inline e i file riservati ([00ee749](https://github.com/alby69/wiki-forge/commit/00ee749d7b24108754eb2f8712614bd386b38fcb))
* **thesis:** compile chapters from wiki/capitoli with filename ordering ([afcb2af](https://github.com/alby69/wiki-forge/commit/afcb2af91646bfad15b21231f59d1d497d94ae91))
* **tools:** resolve Script Control Panel empty menu ([aac3467](https://github.com/alby69/wiki-forge/commit/aac3467088c1436e27a905a84a4fbffd25962504))
* **ui:** always-visible editor Save button, safe preview save and visible save confirmation ([ccb25bd](https://github.com/alby69/wiki-forge/commit/ccb25bd8af62ccd7847327d50ab35e1d0a5f42bf))
* **ui:** collapse Node Info panel by default ([084865e](https://github.com/alby69/wiki-forge/commit/084865e1f5b07939c0e7b0d4bb09b9bd8493b63d))
* **ui:** in vista singola l'editor torna a occupare tutta la larghezza ([6c91107](https://github.com/alby69/wiki-forge/commit/6c9110734b7302ac469c1f789a3d540ae6a3bb40))
* **ui:** interactive force-graph (zoom/pan/drag, hover, click-to-open) + zoom controls ([fd3ccad](https://github.com/alby69/wiki-forge/commit/fd3ccad82ef6e3af3acf70381bc4917279ef1c2b))
* **ui:** keep collapsed sidebar toggle from overlapping the editor title ([ae10803](https://github.com/alby69/wiki-forge/commit/ae10803438cafe95e444989d9d88681eca717d25))
* **ui:** keep toolbar menu above main panes ([1af7219](https://github.com/alby69/wiki-forge/commit/1af72197346a2f51e2223ad6056991b55f8661cf))
* **ui:** keep view modes on first header row ([a54adf4](https://github.com/alby69/wiki-forge/commit/a54adf4c509b6bf3a21b39abf5fa9cefac653cc4))
* **ui:** make Split an explicit toggle and keep single panes full width ([d91c429](https://github.com/alby69/wiki-forge/commit/d91c4296d53a8ac6f4db72ec287f99df62315434))
* **ui:** place File toggle inside the view segmented control ([f7c6709](https://github.com/alby69/wiki-forge/commit/f7c6709da38a10c0d6fd52685cf2adb50b476c2f))
* **ui:** point vault glob at repo-root wiki/, resolve cross-folder wikilinks ([228010a](https://github.com/alby69/wiki-forge/commit/228010aa40b3d143dafed7d199c44178a806f318))
* **ui:** rename scratchpad view label to Note ([889d5e2](https://github.com/alby69/wiki-forge/commit/889d5e29d0b8a758d597fe9fb57d98f4f391a766))
* **ui:** repair Simple Mode placement, view-mode state and layout bugs ([6641d49](https://github.com/alby69/wiki-forge/commit/6641d49145ecc826ca77ed967fc07ff16c478b0f)), closes [#simple-mode-slot](https://github.com/alby69/wiki-forge/issues/simple-mode-slot) [#header-bar-root](https://github.com/alby69/wiki-forge/issues/header-bar-root)
* **ui:** scope viewer/graph to wiki/ only, exclude raw/ working inbox ([01d5def](https://github.com/alby69/wiki-forge/commit/01d5def6c360a30c18ecdb967d006e182f2f425f))
* **ui:** wrap CodeMirror lines so editor header actions stay on screen ([48dbf2c](https://github.com/alby69/wiki-forge/commit/48dbf2cd3dd1bf2e93ba8b5f1474dd3b2fe666af))
* upgrade libzstd1 in Dockerfile for Trivy CVE-2026-124851 ([7b89018](https://github.com/alby69/wiki-forge/commit/7b89018fa9c86302add99c0edccbe254653151b8))
* use absolute path for opencode CLI in config.toml ([7831dd9](https://github.com/alby69/wiki-forge/commit/7831dd975cca8313434e083ba1ccc62ec95f35bb))
* use Node 22 base image for node:sqlite support ([5bd191e](https://github.com/alby69/wiki-forge/commit/5bd191e30f789ea1ec1f1390c314a69e70e754ae))
* use Node 22 in CI for node:sqlite support ([2badb7b](https://github.com/alby69/wiki-forge/commit/2badb7bef7d164e3c5db3307ca6558aa739892da))
* valid opencode CLI invocation, auto-detect binary path, port 5173 ([a549863](https://github.com/alby69/wiki-forge/commit/a549863967a35ce036fda62d3007d51e2a7e347d))
* **viewer:** niente anchor annidati nella sezione Sources ([3e4f601](https://github.com/alby69/wiki-forge/commit/3e4f6017c7735feb17ca1b3464b08d748644b870))
* **vite:** resolve shared TypeScript aliases in the dev server ([29435db](https://github.com/alby69/wiki-forge/commit/29435db3bbaa786584d9b9ef881b36d66b14f0f2))
* **wiki:** ripristina frontmatter OKF corrotto e corregge la generazione dei tag ([b410eee](https://github.com/alby69/wiki-forge/commit/b410eeef8146459de8fbe4842e78501645587768))


### Features

* /rollback agent command (fase E) ([f78cb72](https://github.com/alby69/wiki-forge/commit/f78cb7294975e2e5f3d3564f2b0de31c1bcff63e))
* add AI Knowledge Engineering Suite (CQ, ODP, Neuro-Symbolic, KE Maturity, MCP) ([dc457d4](https://github.com/alby69/wiki-forge/commit/dc457d4f524cfe569d3348b50f6bce695218781e))
* add GGUF upload and local model activation ([d0c2508](https://github.com/alby69/wiki-forge/commit/d0c25082df0972a608af48fa5b4b93c353f29cfe))
* add Knowledge Engineer Use Cases & Guided Workbench ([c22b0a3](https://github.com/alby69/wiki-forge/commit/c22b0a3b800a375cbe2525c8c63f67643f9ddbb4))
* add multi-project support and GUI config manager ([035bded](https://github.com/alby69/wiki-forge/commit/035bded926dd73be3093eb8dbc318ba7a128b083))
* add NotebookLM Markdown import script and tests ([1c5964e](https://github.com/alby69/wiki-forge/commit/1c5964e2bc30269374b27d6583303957d618c8f5))
* add NotebookLM-inspired study and synthesis commands ([bc2ed73](https://github.com/alby69/wiki-forge/commit/bc2ed736761fa5a6e6e58c8d149be8546a9ca3c9)), closes [raw/file.md#L10-L20](https://github.com/raw/file.md/issues/L10-L20)
* add one-click launchers and pre-built GHCR docker images ([fdea12e](https://github.com/alby69/wiki-forge/commit/fdea12e8ced26c9e3f78122b5a44e34eb34bf5c2))
* add Scenario-Driven Interactive Wizard System ([b76c505](https://github.com/alby69/wiki-forge/commit/b76c505e8610e7037beaca935ceab0f5431089ec))
* Add Semantic Knowledge Graph & Zettelkasten extension ([335e7ee](https://github.com/alby69/wiki-forge/commit/335e7ee685be9d21586ac67aebf4e3b1b7805b8d))
* add tesi project knowledge base and fix sidebar folder nesting ([2440490](https://github.com/alby69/wiki-forge/commit/244049059ec0d44e9ca7c6fa1498c9902c9b02a7))
* add thesis chapters and structure based on design doc ([ee2a303](https://github.com/alby69/wiki-forge/commit/ee2a30347f55c13ca50641296033465cab5ae6ab))
* add Wiki-Forge Thesis Edition workflow and tools ([4849d5a](https://github.com/alby69/wiki-forge/commit/4849d5a63b0d504d88c8b59d44133c7700f8af1c))
* agent chat window maximize, /verify command, command menu, KE workbench fixes ([1154d86](https://github.com/alby69/wiki-forge/commit/1154d86839188f8bdc349c47a7b1fc32bb915350))
* **architecture:** complete API-first decoupling and worker split ([27b2c4e](https://github.com/alby69/wiki-forge/commit/27b2c4e17aee39f399d528ca7ca6b29e49a7b957))
* architettura, tag testuali, filtro numeri, skill ([5db6996](https://github.com/alby69/wiki-forge/commit/5db69967acc4e6c64b0fa529ef723296543e04ab))
* **arch:** scope tooling to selected project and decouple runtime ([73ab03c](https://github.com/alby69/wiki-forge/commit/73ab03cbe1b0963aab82f29eea95b8f930b844e2))
* **auth:** add opt-in RBAC bus gate with project/folder isolation (B3) ([317d422](https://github.com/alby69/wiki-forge/commit/317d4223b016c8aabcbc7fa81764870192a37c8c))
* **auth:** add pluggable IdP adapters (B6) ([e1f5551](https://github.com/alby69/wiki-forge/commit/e1f5551b29d795e76a66247beaaabca0d6f19b5e))
* **auth:** add server-derived Principal to command context (B1) ([5f6091c](https://github.com/alby69/wiki-forge/commit/5f6091c14bffd5b80cc7fe1960cf77c474afc65a))
* **auth:** add server-side users and Focus/Developer UI ([918c8a6](https://github.com/alby69/wiki-forge/commit/918c8a6b3bce3ea08de5dd13b4d88f303b4f0aac))
* **auth:** add typed identity UI (B7) ([9ace673](https://github.com/alby69/wiki-forge/commit/9ace673df0a562235bf295c0428e528bdebc4442))
* **auth:** bind provenance to server principal (B5) ([9f3498a](https://github.com/alby69/wiki-forge/commit/9f3498ac58dfdc806665cee00790c7624c5d1e69))
* **auth:** declare inert RBAC role catalogue and TOML reader (B2) ([abb47ba](https://github.com/alby69/wiki-forge/commit/abb47baf2b259b53f7e09219cae6ab37e627406e))
* **automation:** add scheduling UI for script jobs (S4) ([2f64349](https://github.com/alby69/wiki-forge/commit/2f64349227322f73939df4a44342f1603c2e8ad0))
* **automation:** add script scheduling API with hot-reload (S3) ([3179126](https://github.com/alby69/wiki-forge/commit/31791261f5e2ab9a7a491c4ccdeea5fbd5991f2e))
* **automation:** centralize script safety metadata (S0) ([a15112b](https://github.com/alby69/wiki-forge/commit/a15112b2bc66e5c9e8f31c168752dad3870fbd3d))
* **automation:** refine script job approvals and audit (S2) ([04bfed9](https://github.com/alby69/wiki-forge/commit/04bfed9a13c835cf3b93612e4b348f1c78d49b6e))
* **automation:** support scheduled script jobs (S1) ([1b266a4](https://github.com/alby69/wiki-forge/commit/1b266a46831e3e04f574dcae65d5e0e4ff0a36e6))
* B/C completati + doc aggiornata (versioning) ([cae4d6b](https://github.com/alby69/wiki-forge/commit/cae4d6bd6c5d1040a55f910dac4987a9b34eaac5))
* **chat:** applica in modo deterministico le modifiche proposte (blocchi wiki-edit) ([d611b8e](https://github.com/alby69/wiki-forge/commit/d611b8e3e017c548284fc8b5c9e3d6d8e982c2cf))
* chiudi 93b/96b/97/97b/100b, igiene verify, SSRF [::1], costo LLM, audit turno, red-team ([a8051cc](https://github.com/alby69/wiki-forge/commit/a8051cc4918010536646f352f306bd48157ffc7c))
* complete ROADMAP v3.0.0 (OKF trust badges, MCP server, gardener agent, Playwright E2E) ([5f2139f](https://github.com/alby69/wiki-forge/commit/5f2139fe54a722a45f40203c197773a4aca7b445))
* **deploy:** add Render runtime configuration ([48e3ccb](https://github.com/alby69/wiki-forge/commit/48e3ccb0d6b935fb1f04cbf560f8561048dbdbcc))
* **docs:** self-documentation wiki from docs/ (Fase 70-75) ([002496b](https://github.com/alby69/wiki-forge/commit/002496b9d3f36e351d1e11fe4ebdaccb9499b540))
* **docs:** wiki-to-program change bridge with F6 approval (Fase 76) ([b0a6a1c](https://github.com/alby69/wiki-forge/commit/b0a6a1cb230e0a94cb33c9d1097fe05fc7fa89c9))
* **editor:** migrate note editor to Milkdown/Crepe ([727ac73](https://github.com/alby69/wiki-forge/commit/727ac7364e485f1144906b1ed241977d513b3302))
* elevate platform to complete Knowledge Engineering suite ([c0e29f2](https://github.com/alby69/wiki-forge/commit/c0e29f2f9c6eb23076673504faa3b307f6a4108a))
* evolve wiki-forge template to v2.0 with command reference ([6651e90](https://github.com/alby69/wiki-forge/commit/6651e9071e9542aa2f74e35840041262b1b42fc5))
* **frontend:** complete UI/UX KISS/DRY overhaul and project lifecycle (Fase 78) ([fda73f2](https://github.com/alby69/wiki-forge/commit/fda73f24cc68d184f4fc9d20421b87d184ef4777))
* **gguf:** add one-click local model deactivation ([714b198](https://github.com/alby69/wiki-forge/commit/714b19878f03d18d11b1558bda1f4568e79182ee))
* **graph:** add declarative Neo4j routes (C4) ([e10b960](https://github.com/alby69/wiki-forge/commit/e10b960fde314a52a31b62d1f4942a6487e6a3c9))
* **graph:** complete C6-C8 reconciliation and event sync ([e324233](https://github.com/alby69/wiki-forge/commit/e32423344e7352923378992506b960a948a89fa3))
* **graph:** escludi cartelle dal grafo con checkbox nel pannello controlli ([d8ac906](https://github.com/alby69/wiki-forge/commit/d8ac906de559fe99fa0afb1808a654d5f23dc5ee))
* **header:** customizable toolbar via flags in the overflow menu ([21be526](https://github.com/alby69/wiki-forge/commit/21be5265187e295dfe6487ecfaf48b07f790b349))
* **help:** context-sensitive in-app help, /help command, sidebar collapse, editor Cronologia ([0d604ea](https://github.com/alby69/wiki-forge/commit/0d604ea34d1c8362b576b9f60e0abd9fab8da617))
* implement enterprise semantic knowledge graph & stateful GraphRAG system ([94c2442](https://github.com/alby69/wiki-forge/commit/94c24424e9208b43845639980d3055d94819bda7))
* implement llm_wiki benchmark parity features (Moduli A-G) ([a67c448](https://github.com/alby69/wiki-forge/commit/a67c448912413312dc013be8a688bf3a796a3b8e))
* implement Phase 22 OpenCode Chat & direct file persistence ([2054aba](https://github.com/alby69/wiki-forge/commit/2054aba7276fd5a0c6b05a3d20ed3d7e484cfeab))
* implement phases 90-95 (docs metrics, CI, state root, contract, retrieval, citations/PROV-O) ([659482d](https://github.com/alby69/wiki-forge/commit/659482da5195023ab82bd2352508fa891baa6fd3))
* implement professional UI file explorer and vault filesystem management ([925709b](https://github.com/alby69/wiki-forge/commit/925709bdfd937cf086910c290378a3a854a01297))
* implement versioning engine, Web UI components, trust badges, and MCP server ([f73eb2a](https://github.com/alby69/wiki-forge/commit/f73eb2a4d29f87b8920030bf3ab215b305c242f5))
* **import:** one-shot markdown import reusing canonical ingest/compile pipeline ([d648859](https://github.com/alby69/wiki-forge/commit/d64885998dc29289890225fa96ea4cd5a8923fa5))
* improve DX, resilience, Python tests, graph clustering, MCP KE tool, and ROADMAP ([9cee57f](https://github.com/alby69/wiki-forge/commit/9cee57f473ffe1251d69edef632d45cc6c2b7b5d))
* integrate advanced skills, OKF MCP server, and trust badges ([d81862a](https://github.com/alby69/wiki-forge/commit/d81862aa15fc458eabac631ce2cdef911c30129a))
* integrate OKF v0.2 standard and update documentation ([75aa75b](https://github.com/alby69/wiki-forge/commit/75aa75bf67cad1798b3957e9544c70f1e4d488f2))
* Integrate Python Script Control Panel into Web UI v2.8 ([0616708](https://github.com/alby69/wiki-forge/commit/06167087972177ca306614dc474db61a8955581a))
* **ke-cockpit:** add unified health, procedure engine & changeset vault ([4ef6ef5](https://github.com/alby69/wiki-forge/commit/4ef6ef5a1ffc062264b57128b2bcbdd72d427268))
* **ke:** implement Typed Schema and Schema Linting Engine (Ticket 1) ([7b47212](https://github.com/alby69/wiki-forge/commit/7b4721238ff68e0b41bdc3554823e736a9e633da))
* **ke:** LLM policy agent and event triggers with human approval (F5-F6) ([0f61c68](https://github.com/alby69/wiki-forge/commit/0f61c6855e21412ac01e6b839356096239026143))
* **ke:** scheduled agents for the six CommonKADS use cases (F0-F4) ([84ca5e9](https://github.com/alby69/wiki-forge/commit/84ca5e9729c0774fb2b0261a29c6e9d6785ae831))
* **kg:** implement Knowledge Graph & GraphRAG extensions ([6f4dbf7](https://github.com/alby69/wiki-forge/commit/6f4dbf735a787110a3eb9b9598f5580578488c39))
* **l4:** add unified read-only findings (A1) ([97198ff](https://github.com/alby69/wiki-forge/commit/97198ffddd934e797175a8f7f2d5c853e7789494))
* **l4:** complete bounded autonomy and deterministic repair ([fa1bc4a](https://github.com/alby69/wiki-forge/commit/fa1bc4ac2c17d785eec11530f3a3d45ebd95164e))
* **l4:** persist F6 event triggers (A2) ([382d0b9](https://github.com/alby69/wiki-forge/commit/382d0b9ba4aa3f8cf15d054bb872fc3eec3e5108))
* **l4:** stage findings as reviewable changesets (A3) ([177bcab](https://github.com/alby69/wiki-forge/commit/177bcab0799be452f7e5f3b1f386dd075151d594))
* make agent chat work inside Docker by mounting host opencode ([cfb9ff5](https://github.com/alby69/wiki-forge/commit/cfb9ff5ae2501754e2461ca5fd20f5fdff05ad91))
* meaningful tag cloud (freq-scaled, namespaced) + suggest_tags.py vocabulary ([1a2113e](https://github.com/alby69/wiki-forge/commit/1a2113e74990c095eb1181b0bc73de3776ce262e))
* **neo4j:** add injectable client with lazy driver (C1) ([60aa991](https://github.com/alby69/wiki-forge/commit/60aa99165c74ee26e8e8fa80693cce7fc299699a))
* **neo4j:** add read-only Cypher service (C3) ([a91c78d](https://github.com/alby69/wiki-forge/commit/a91c78d1896250423f3769f1f8ebc477a32f76b2))
* **neo4j:** make vault sync real (C2) ([e688540](https://github.com/alby69/wiki-forge/commit/e6885402b8f75f99519c377f1c72dc957f3df2b5))
* **neo4j:** reconcile DB changes into reviewable changesets (C5) ([3fa6fb4](https://github.com/alby69/wiki-forge/commit/3fa6fb476da2c2b3faf7fb1d27d9505afe448e56))
* phase 104 (0 manifest gaps, all slash commands implemented) ([88e0c52](https://github.com/alby69/wiki-forge/commit/88e0c52519323bbf18a314241bd363afe88e16be))
* phase 105 roadmap audit and consistency gate ([447fa89](https://github.com/alby69/wiki-forge/commit/447fa897a4c9b5452ec545a425f88ecee9629374))
* phase 106 MCP tool profiles and RBAC filtering ([fe05a75](https://github.com/alby69/wiki-forge/commit/fe05a75d8684349d990ae479946505d9b20d2609))
* phase 107 isolation model supply chain and airgap ([c35b7d4](https://github.com/alby69/wiki-forge/commit/c35b7d47a519a693b5145cf3f09683f0d01248d5))
* phase 108 end-to-end eval trends and ratchet ([e140407](https://github.com/alby69/wiki-forge/commit/e140407d381b2153be0c8f78b2090d39771a0250))
* phase 109 contradictions and source drift ([f56055f](https://github.com/alby69/wiki-forge/commit/f56055f817cadad504dc9c248163466382db37ea))
* phase 110 ingestion quality ([66e682f](https://github.com/alby69/wiki-forge/commit/66e682f904f08bfd7aec490a66a39162a2dd997b))
* phase 111 team review ([4705708](https://github.com/alby69/wiki-forge/commit/4705708a34b8f2246993ac9d65c1601ecdbe3eb7))
* phase 112 tracing end-to-end e uso IA ([505f6dd](https://github.com/alby69/wiki-forge/commit/505f6dd94ffd9a073aea2b5b46426ad44acedb04))
* phase 96 content security (detector, redaction, SSRF, changeset risk) ([e2836f5](https://github.com/alby69/wiki-forge/commit/e2836f5cd972f7d564739474b0db689bdd941abe))
* phase 97 llm observability, metrics and daily budget ([7f4bccd](https://github.com/alby69/wiki-forge/commit/7f4bccdc0d6b4e001bee943ebf4262b49c303009))
* phase 98 collaboration (sqlite, acl, presence, 3-way merge, activity feed) ([408222b](https://github.com/alby69/wiki-forge/commit/408222b760e491bb2f9d02036d9c0273d879b8a6))
* phases 99-103 (publishing, packs, bench, release) ([80ead36](https://github.com/alby69/wiki-forge/commit/80ead36d787a184fefa73b264d22be1c39c6e075))
* project-scoped scratchpad with delete/resize, clean temp artifacts ([fd5b5f8](https://github.com/alby69/wiki-forge/commit/fd5b5f88faf51e7e9b6821475a83d5157a242ea5))
* real multi-provider LLM integration, workflow engine, and security hardening ([577edd7](https://github.com/alby69/wiki-forge/commit/577edd7061b179033babf0f03c7ca94be8e5977f))
* **research:** Research Studio con sei schede di interrogazione ([5573d5c](https://github.com/alby69/wiki-forge/commit/5573d5cc424d4f94a616de8a1e9d12799318b38b))
* **research:** save consult answers to wiki and scratchpad ([fae39ac](https://github.com/alby69/wiki-forge/commit/fae39ac2453194560b5f820d3fb617f23e17d3e0))
* **review:** Review Studio con schede orizzontali ([a4df06d](https://github.com/alby69/wiki-forge/commit/a4df06d52a0be0e1eef195d64b306cee8019b8d0))
* ripresa ROADMAP, chiusure parziali 93b/96b/97b/100b/102b e stato reale aggiornato ([b9e6ab2](https://github.com/alby69/wiki-forge/commit/b9e6ab28ed4a47d06bf9e3908c09d09ab791910f))
* **ui:** add Study Studio for study and synthesis commands ([c642e53](https://github.com/alby69/wiki-forge/commit/c642e53abc77489ed8e367a4ab6d4a051f7ff845))
* **ui:** add undo/redo and formatting toolbar to Markdown editor ([db34bf5](https://github.com/alby69/wiki-forge/commit/db34bf585850d1e738f485d54e0171bf51b91ad9))
* **ui:** clickable tag chips to filter explorer and graph ([2756a83](https://github.com/alby69/wiki-forge/commit/2756a83808e628de349b0ec66210fd8cae0f71cb))
* **ui:** CodeMirror 6, LLM streaming, chat history & CSS refactoring ([64c1925](https://github.com/alby69/wiki-forge/commit/64c192591ba4dfbf5af24f93e11445453889c0a3))
* **ui:** complete RBAC matrix, ZIP export and ambient backgrounds ([da2e339](https://github.com/alby69/wiki-forge/commit/da2e3394ef197b9db8842c223ffec42b6e2efe26))
* **ui:** editor Save & Cancel actions and wizard management in chat ([8ef4d54](https://github.com/alby69/wiki-forge/commit/8ef4d543aea044de2680f59f5aea75d172bdd9db))
* **ui:** graphical templates, File toggle and three-pane split ([44e9d76](https://github.com/alby69/wiki-forge/commit/44e9d7693b10a7526b9d2c4bb210701402f8b5be))
* **ui:** implement Dual-Mode Shell & UI/UX Overhaul ([b5d4149](https://github.com/alby69/wiki-forge/commit/b5d4149c5f4aa623acfbbe186dceb25651975ecd))
* **ui:** implement Phase 43 UI/UX polish, accessibility, and testing ([95de174](https://github.com/alby69/wiki-forge/commit/95de174db5b69a3317dc5400a6e728ce42f43c21))
* **ui:** implement Phase 43 UI/UX polish, accessibility, and testing ([3231900](https://github.com/alby69/wiki-forge/commit/3231900c24639d7bc64d7b0471d9889aa4c931e7))
* **ui:** move simple-mode pills into header, toggle mode via badge, remove overlay and OKF badge; reindex tesi wiki ([00a91c6](https://github.com/alby69/wiki-forge/commit/00a91c628532941213b93c9760ae72ed5b1e4978))
* **ui:** Obsidian-style collapsible file explorer in sidebar ([5908e67](https://github.com/alby69/wiki-forge/commit/5908e67eeb7627a325e0e1d278352feaf8c1881a))
* **ui:** RBAC-aware preferences and user management UX ([17c5b77](https://github.com/alby69/wiki-forge/commit/17c5b771e09737aa8dd2673d1c79ddad01b69b19))
* **ui:** re-apply Editor/Graph/Split mode on toggle for robust panel isolation ([8776ace](https://github.com/alby69/wiki-forge/commit/8776ace24e3a8ea15d1e85b3d97420e7a9e6a88b))
* **ui:** rename documents by title and repair wikilinks ([fb324f8](https://github.com/alby69/wiki-forge/commit/fb324f811b806a2e73a7843fd1cda1f6eb8d749a))
* **ui:** render markdown preview with clickable wikilinks + edit toggle ([ec8509a](https://github.com/alby69/wiki-forge/commit/ec8509a87d43bc635f4962b93aa71d64ec21446b))
* **ui:** toggle pannelli (Editor/Scratchpad/Graph), Node Info collassabile, tag cloud ridimensionabile ([618ddf4](https://github.com/alby69/wiki-forge/commit/618ddf432d8c1dd39d10db8c937eef7599cb4105))
* unify state root and add local SLM reasoning ([614bafc](https://github.com/alby69/wiki-forge/commit/614bafc5f2a099d3c001f5aecfa6fb804863c87d))
* versioning.py fase A (commit automatici) ([bdfeeeb](https://github.com/alby69/wiki-forge/commit/bdfeeeb8b817f90a570a64a4893152c33d170838))
* wiki/versions/ snapshot folder (fase D) ([06ae476](https://github.com/alby69/wiki-forge/commit/06ae4763b0261997f2fc88da05851bff2aead4c0))
* **wiki:** keep user notes out of docs projection ([73cf403](https://github.com/alby69/wiki-forge/commit/73cf403a2dd7c60c7ad6a17d38fc708c5596c9d9))


### Performance Improvements

* **launcher:** avoid unconditional docker pull on startup ([62d2da2](https://github.com/alby69/wiki-forge/commit/62d2da27f93830ff7f6e1048e26f5184497ad0d1))

# Changelog

All notable changes to the `wiki-forge` template will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Release e distribuzione verificabili (Phase 103b, locale) — 2026-12-02

- `.github/workflows/release.yml`: gate `npm run verify`, semantic-release automatico (`.releaserc.json`: changelog `docs/riferimenti/CHANGELOG.md`, tag `v${version}`, npm no-publish, GitHub Release), `id-token: write`.
- `.github/workflows/docker-publish.yml`: GHCR `wiki-forge`, `wiki-forge-ui`, `wiki-forge-api`, `wiki-forge-kg-api`, `wiki-forge-worker`; multi-arch; tag `v4.2.0`; **cosign keyless** sign + verify.
- Nuovi `Dockerfile.api`, `Dockerfile.kg-api`, `Dockerfile.worker`; `docker-compose.prod.yml` `ui`/`api`/`kg-api`/`worker`.
- **Non pubblicato in questo ambiente**: nessun push GHCR / `cosign verify` eseguito / GitHub Release `v4.2.0` creata. `docker compose config` valido; `npm run verify` verde.

### Accessibilità, UX e wizard persistente (Phase 101) — 2026-12-02

- Wizard **persistente lato server**: `OnboardingWizard` salva stato in `config.toml` `[wizard]` + `localStorage`; ripresa dopo reload; localStorage non clobberato; (oltre alla persistenza server già prevista).
- Focus trap `src/frontend/core/focusTrap.ts` + `aria-modal`; applicato a wizard e tre Studio.
- Alternativa testuale al grafo `.wf-graph-text-alt`; `#graph-root role=img`.
- Audit `axe` WCAG 2.2 AA + i18n + budget UI (vedi 101b); ROADMAP Phase 101 ✅.

### Accessibilità e i18n verificati (Phase 101b) — 2026-12-02

- E2E `tests/e2e/accessibility.spec.ts`: audit `axe` WCAG 2.2 AA (`@axe-core/playwright`) su editor, Review/Study/Research Studio, grafo e impostazioni; zero violazioni serious/critical.
- Remediation accessibilità verificata dallo scan `axe`: contrasti WCAG AA (pulsanti primari, `.tree-file-active`, `.hint`/`.wf-st-hint`, `.wf-rq-hint`, `.wf-rs-tab .hint`, research `.wf-rs-btn.primary`, `#config-save-btn`) e associazione label `for=` sui campi `cfg-proj-*`.
- Gate CI i18n `tests/i18nCompleteness.test.ts`: parità chiavi IT/EN, nessuna stringa vuota, chiavi valide; `IT`/`EN` esportati in `strings.ts`.
- Budget prestazioni UI `tests/e2e/performance.spec.ts` su vault di prova (editor <10s, grafo <6s).
- Ripresa wizard in UI `tests/e2e/wizardResume.spec.ts`: reload a metà passo riprende lo step (`OnboardingWizard` `localStorage`).
- ROADMAP Phase 101b ✅.

### Interoperabilità accademica (Phase 99 + 99b) — 2026-12-02

- Nuovo `scripts/bibliography.py`: parser BibTeX senza dipendenze, normalizzazione CSL-JSON, import vault **Zotero** (`items[].data`, `creators`, `itemType`, citation-key/key), cite key stabili e risoluzione `[@key]` (gruppi/prefissi/suffissi, codice fenced intatto); emissione CSL-JSON per citeproc.
- `scripts/import_bibliography.py`: formati `bibtex|csl-json|zotero|auto`, nota `wiki/bibliography.md`, sidecar CSL-JSON.
- `scripts/generate_thesis.py`: `--bibliography`, `--citations resolve|keep`, sezione `## Bibliografia`, sidecar `*_bibliography.json`, `--csl`, avvisi citazioni non risolte; `build_thesis` retrocompatibile.
- `scripts/export_thesis_pdf.py`: Pandoc citeproc opzionale `--bibliography/--csl/--template/--citeproc`, default `templates/print/csl/apa.csl`; `templates/print/thesis.latex` completato con `CSLReferences`.
- Nuovo `templates/print/csl/apa.csl` (stile autore-data senza dipendenze).
- Nuovo `scripts/export_docx.py`: Pandoc DOCX con `--reference-doc/--csl/--bibliography/--citeproc`, validazione Office ZIP; script registrato `export_docx`.
- `scripts/export_static_site.py`: `search-index.json`, `graph.json`, `index.html`+`assets/`, ricerca/grafo locali, pagine HTML per nota, copia Markdown byte-identica, sola `status: stable`, esclusione `raw/`, wikilink Obsidian; `export_static_site` registrato.
- Registry SSOT rigenerato: 32 script; `scripts/import_bibliography.py`, `scripts/export_docx.py`, `scripts/export_static_site.py` in `script_schema.py`.
- Test: `tests/python/test_bibliography.py`, `test_import_bibliography.py`, `test_generate_thesis_bibliography.py`, `test_export_docx.py`, `test_export_thesis_pdf.py`, `test_export_static_site.py`, `test_obsidian_vault.py`.
- Docs: `docs/guida/THESIS_GUIDE.md`, `docs/help/esportare.md`, `docs/riferimenti/ROADMAP_AUDIT.md`, ROADMAP Fase 99/99b ✅.

### UI di revisione collaborativa (Phase 98b) — 2026-12-02

- Nuovo `src/shared/domain/conflictBlocks.ts`: parsing dei marker di conflitto, risoluzione per blocco (`ours`, `theirs`, `both` o testo libero), conteggio dei blocchi irrisolti e preservazione dei marker malformati.
- `ChangesetReviewModal` mostra un controllo per ogni blocco e rigenera il testo risolto prima di inviare `resolutions` a `changesets.apply`; nessun marker non risolto raggiunge il filesystem.
- Nuovo `src/frontend/components/collab/CollaborationPanel.ts` con tab Presenze, Notifiche, Attività e Coda revisioni; azione `global:collab`, heartbeat presenza, assegnazione revisioni e ack delle notifiche.
- Nuove route tipizzate `collab.presence.list/touch`, `collab.activity.list`, `collab.lock.acquire/release`, `reviews.notifications` e `reviews.notifications.ack`; notifiche persistite in `.wiki-forge/review-notifications.jsonl` con read state in `.wiki-forge/review-notifications.acks.json`.
- Test nuovi: `tests/conflictBlocks.test.ts`, `tests/collaborationApi.test.ts` e `tests/e2e/collaborationConflict.spec.ts` (due utenti, conflitto a tre vie e verifica finale senza perdita di dati).
- Manifest e documentazione rigenerati: **123 route HTTP, 179 handler bus, 131 tool MCP, 0 gap**.

### Tracing end-to-end, pannello Uso IA e log sicuri (Phase 112) — 2026-11-30

- Il client condiviso genera un header `traceparent` W3C (`00-<32 hex>-<16 hex>-01`) per ogni richiesta, salvo override esplicito.
- Il gateway propaga il trace, crea `wikiforge.http.request`, propaga il bus e risponde con il `traceparent` aggiornato.
- Il bus crea `wikiforge.bus.command` con attributi `bus.command`, correlation id, progetto e actor.
- Deep Research collega HTTP → bus → `research.deepResearch.plan`, `retrieve`, `synthesize`, `persist`; tool Python e LLM creano span dedicati.
- Nuovo endpoint read-only `GET /api/observability/usage` (`observability.usage`, capability `Reader`) con metriche LLM, utilizzo giornaliero e span filtrabili per `traceId`.
- Il pannello **Uso IA** nella UI script è read-only, con refresh e visualizzazione dei span; log LLM/server diventano strutturati e privati; il wrapper LLM registra sempre span e metriche.
- Dashboard Grafana di esempio in `docs/operations/grafana-uso-ia.json`.
- Verifica: `npm run typecheck`, `node --import tsx --test tests/observability.test.ts tests/docsWikiScope.test.ts`, `npm run manifest`, `npm run roadmap:check`.

### Revisione di team e sincronizzazione Git-native (Phase 111) — 2026-11-30

- Nuovi comandi `git.status` e `git.roundtrip`: il changeset applicato viene committato, opzionalmente pushato e trasformato in PR tramite API GitHub con `GITHUB_TOKEN`; ogni file letto da `HEAD` deve conservare lo SHA256 del file applicato.
- `ChangesetReviewModal` mostra i conflitti merge a tre vie con testo unito e campi di risoluzione; `changesets.apply` accetta `resolutions`, rifiuta marker non risolti e registra `resolutionSha256`, `resolvedBy` e `resolvedAt`.
- La promozione a `stable` della nota scritta dallo stesso attore è bloccata con `403 four-eyes-violation` e audit in `.wiki-forge/review-audit.jsonl`; il reviewer può invece promuovere la nota.
- La coda revisioni supporta assegnazioni persistenti e notifiche `review.assigned` in `.wiki-forge/review-notifications.jsonl`.
- Verifica: `npm run typecheck`, test mirati changeset/review/bus/manifest e `git diff --check` verdi; manifest rigenerato con 115 route, 176 handler bus e 0 gap.

### Ingestione robusta con report di qualità (Phase 110) — 2026-11-30

- Nuovo `src/backend/wikiforge/ingest/quality_report.py`: report per conversione con pagine senza testo, tabelle/immagini perse, encoding, lingua, metadati e flag rischio in `.wiki-forge/health/ingestion/latest.json`.
- `conv2md.py` stampa un avviso per ogni perdita e non sovrascrive i file `raw/`; `ingest_queue.py` deduplica per SHA-256 e simhash con distanza ≤3 e marca i duplicati senza riconvertirli.
- `ingestionModule.ts` usa `spawnManaged`, rimuove il flag `--cot` non supportato e applica il sandbox bubblewrap in modalità air-gapped.
- Health Score espone `ingestion_warnings`, `ingestion_losses` e `ingestion_duplicates`; il gate L4 resta chiuso finché restano perdite di conversione.
- Verifica: `pytest tests/python/test_ingestion_quality.py`, `npm run verify` e `git diff --check` verdi.

### Contraddizioni, invecchiamento e drift delle fonti (Phase 109) — 2026-11-30

- `ontology_rules.py` emette finding A1 `contradiction` e `source_drift` per wikilink tipizzati in conflitto e digest `raw/` non più validi.
- I finding di drift diventano changeset A7 che propongono `status: needs_review`; la nota originale resta immutata fino all'approvazione umana.
- Nuova procedura `ke.weekly-staleness`, use case 9 e job schedulato `weekly-staleness-drift` con `auto_apply = false`.
- Health Score espone `contradictions`, `source_drift_notes` e `needs_review_notes`; il gate L4 resta chiuso finché contraddizioni o drift sono aperti.
- Verifica: `npm run verify`, `pytest tests/python/test_staleness_drift.py` e `git diff --check` verdi.

### Valutazione end-to-end e regressioni nel tempo (Phase 108) — 2026-11-30

- Nuove suite deterministiche `answers` e `tools` alongside `retrieval`: 14 risposte ancorate e 45 richieste `core` generate da `COMMAND_MANIFEST`; `npm run eval:suites:check` blocca drift delle suite.
- `scripts/run_eval_e2e.mjs` calcola faithfulness, citazioni verificate, astensioni corrette e tool-accuracy con provider mock; il giudice LLM è consultivo e non partecipa al gate.
- `npm run eval:nightly` registra il trend in `.wiki-forge/health/eval/history.jsonl` e applica ratchet −3 punti; `npm run eval:e2e` entra in `verify`.
- `tests/evalE2E.test.ts` verifica gate verde, regressione artificiale intercettata e invarianza del gate con giudice avversariale; `read_retrieval_eval()` ora legge `metrics.hybrid`.
- E2E air-gapped usa il provider `local` mock dentro sandbox; `LlmClientFactory.createFromTomlFile()` non silenzia più i provider bloccati dal profilo privacy.
- Verifica: `npm run eval:e2e`, `npm test`, `npm run verify` verdi.

### Isolamento, supply chain dei modelli e air-gapped verificato (Phase 107) — 2026-11-30

- Aggiunto `docs/architettura/THREAT_MODEL.md` con analisi STRIDE e residue difese in profondità.
- `turnGuard` blocca i comandi chat con effetti dopo la lettura di note con istruzioni nascoste, finché l'utente non conferma esplicitamente nello stesso turno; suite injection estesa a 40 payload con scenari agent/MCP.
- Sandbox bubblewrap per worker LLM e script in modalità air-gapped: rete disabilitata, FS read-only, directory scrivibili esplicite, UID/GID `nobody`, limiti CPU/RAM/tempo; fail-closed se `bwrap` non è disponibile.
- Validatore GGUF con fuzz deterministico su 10.000 input; SHA-256 obbligatorio per registrazione da percorso locale e verificato anche negli upload riprendibili.
- Nuovo profilo `config/airgapped.toml`, validazione `[privacy].mode`, `npm run verify:airgap`, badge `AIR-GAPPED` nella UI, asset reveal locali e job CI dedicato.
- Verifica: `npm run verify`, `npm run verify:airgap` e `git diff --check` verdi.

### Profili di tool MCP e superficie minima (Phase 106) — 2026-11-30

- Nuovo `src/shared/mcp/profiles.ts`: profili `core`, `research`, `study`, `review`, `automation`, `admin`, classificazione deterministica, stima token e lint delle descrizioni; la classificazione è la sorgente condivisa usata anche dal generatore del manifest.
- `COMMAND_MANIFEST.md` generato espone i profili per tool; profilo `core` limitato a 15 tool non mutanti e 1.682 token stimati, con gate in `manifest:check`.
- `[mcp].profile = "core"` aggiunto alle configurazioni; `wf mcp --profile` e `WIKI_FORGE_MCP_PROFILE` consentono l'override.
- `createMcpServer()` filtra `tools/list` per profilo e operazioni RBAC da `ui.access`, con comportamento fail-closed se il backend non è raggiungibile.
- Test: `tests/mcpProfiles.test.ts`, aggiornamento `tests/mcp.test.ts` e `tests/python/test_config_schema.py`.
- Verifica: `npm run manifest:check`, `npm run typecheck`, `npm run verify` verdi.

### Audit di veridicità della ROADMAP (Phase 105) — 2026-11-30

- Nuovo `docs/riferimenti/ROADMAP_AUDIT.md`: tabella `fase | deliverable | prova | esito` per le fasi 90–104, con residui espliciti e prove nei file/test.
- Riconciliazione dashboard e sezioni: fasi 93, 96–103 riportate a 🔄 e sotto-voci `93b`, `96b`, `97b`, `98b`, `99b`, `100b`, `101b`, `102b`, `103b` con il solo lavoro rimasto; rimosso il blocco duplicato della Fase 95.
- Nuovo `scripts/check_roadmap.py` e `tests/python/test_check_roadmap.py`: gate su coerenza dashboard/sezioni, titoli duplicati, `Done:` obbligatorio per ✅ e blocchi metrica generati; integrato in `npm run verify`.
- `scripts/gen_doc_metrics.py` genera il blocco metriche anche in `ROADMAP.md`; `README.md` allineato sulla rimozione del fallback `.wikiforge/`.
- Verifica: `npm run roadmap:check`, `pytest tests/python/test_check_roadmap.py`, `git diff --check` verdi.

### Osservabilità LLM, costi e quote (Phase 97) — 2026-11-27

- Nuovo `src/backend/server/observability/llmObservability.ts`: stato d'uso giornaliero in `.wiki-forge/llm-usage.json`, stima token, `LlmBudgetExceededError` e metriche LLM.
- Nuovo `src/backend/server/observability/llmClientWrapper.ts`: `InstrumentedLlmClient` con controllo soft/hard limit, registrazione metriche e log solo metadati (nessun prompt/nota).
- `LlmClientFactory` avvolge il client quando `daily_tokens > 0`; `parseConfigToml` legge `[llm.budget]`; schema e config aggiornati.
- `/api/metrics` include le metriche LLM; `LlmCompletionParams` esteso con `command` e `correlationId`.
- Verifica: `npm run verify` verde; `git diff --check` verde.

### Sicurezza dei contenuti non fidati e prompt injection (Phase 96) — 2026-11-27

- Nuovi moduli `src/shared/domain/contentSecurity.ts` e `src/backend/wikiforge/security/content_security.py`: detector deterministico di istruzioni nascoste, zero-width, markup nascosto e URL di esfiltrazione; redazione di segreti; `wrapUntrusted`.
- `clip2md.py` valida l'URL (blocco SSRF: localhost, IP privati, link-local, metadata) e scrive `trust: untrusted` con `risk_flags`; corpo redatto.
- `LlmClient` redige i segreti e delimita con `<untrusted-content>` le note non fidate; system prompt aggiornato.
- `ChangesetStore` calcola `riskScore`/`riskReasons`/`requiresConfirmation`; `changesets.apply` richiede `confirm` esplicito; `autonomy` conferma i propri apply.
- Suite `tests/security/injection/` con 20 payload IT/EN.
- Verifica: `npm run verify` verde; `git diff --check` verde.

### Provenienza per affermazione e verifica delle citazioni (Phase 95) — 2026-11-27

- Nuovo `src/shared/domain/citations.ts`: parser di ancore `[^src:ID#Lx-Ly]` e del blocco `sources:`, `claimStats`, `evaluateCitations` (orphan / missing-source / range / hash) e report con coverage.
- Gate in `recordHumanVerification`: blocco su ancore orfane, fonti mancanti e righe fuori range; su `setStable` blocca anche coverage sotto `WIKIFORGE_CITATION_MIN_COVERAGE` e hash mismatch; `applyVerification` scrive i baseline `sha256:` nelle fonti.
- Nuova route `review.citations`, slash `/verify-citations [nota|cartella] [semantic]`, scheda "Citazioni OKF" in Review Studio e `ApiStorage.checkCitations`; verdict LLM opzionale advisory (max 8 ancore).
- Nuovo `src/backend/wikiforge/semantics/prov_exporter.py` (`ProvGraphExporter`) e `scripts/export_prov.py`: esport PROV-O (Turtle/JSON-LD) con nota come `prov:Entity`, ogni ancora come span derivato e ogni `verified:` come `prov:Activity`.
- Nuovo `docs/standard/OKF_EXTENSIONS.md` (indicizzato in `docs/README.md`); documentazione e numeri manifest aggiornati (112 route, 166 handler, 52 slash, 21 con case dedicato, 120 MCP, 32 gap).
- Test: `tests/citations.test.ts` (5 casi) e `tests/python/test_prov_exporter.py` (4 casi).
- Verifica: `npm run verify` verde; `git diff --check` verde.

### Allineamento documentale e metriche generate (Phase 90) — 2026-11-27

- Nuovo `scripts/gen_doc_metrics.py`: estrae i conteggi dal manifest generato, aggiorna i blocchi `<!-- metrics -->` in README e ARCHITECTURE e verifica che la prosa dei documenti attivi non citi numeri diversi.
- `check_docs_sync.py` include il nuovo gate; `docs/README.md` indicizza la proposta `docs/riferimenti/REPO_METADATA.md` e documenta il comando di verifica.
- Conteggi allineati a 111 route HTTP, 164 handler bus, 51 comandi slash (20 con case dedicato), 119 tool MCP e 32 gap noti.
- ROADMAP: aggiunte le fasi 90–104 (mapping 1:1 dalle fasi 29–43 della specifica, perché le fasi 0–89 sono chiuse) con dashboard, Goal, Deliverables e criteri di accettazione; stato dei componenti opzionali dichiarato nel README.
- Verifica: `npm run verify` verde con 604 test Node e 173 test Python; `git diff --check` verde.

### Quality gate CI completo e supply chain (Phase 91) — 2026-11-27

- Nuovo `.github/workflows/ci.yml`: `npm run verify` su push/PR con matrice Node 20/22 × Python 3.11/3.12, installazione Playwright/Pandoc e `git diff --check`; job E2E separato con upload del report.
- Nuovo gate TypeScript: `npm run test:coverage:ts` e `scripts/check_ts_coverage.mjs` con baseline non decrescente fissata a 88.50% e test di regressione; `verify` lo include.
- Nuovo `.github/workflows/security.yml`: CodeQL, `npm audit`, `pip-audit`, gitleaks, SBOM CycloneDX, hadolint sui tre Dockerfile e Trivy; `.github/dependabot.yml` aggiorna npm, pip e Actions.
- Aggiunti `CODEOWNERS`, `SECURITY.md`, template issue/PR e badge CI nel README; `vite` 8.4.0 e `smol-toml` 1.9.1 eliminano le advisory high/moderate. `projectService` normalizza gli oggetti TOML a prototipo nullo introdotti da `smol-toml` 1.9.1.
- Verifica: `npm run verify` verde (608 test Node, 173 Python, coverage TS 88.5%+), `npm audit --audit-level=high` verde (restano 4 low), `git diff --check` verde.

### Chiusura migrazione stato e rimozione fallback (Phase 92) — 2026-11-27

- Rimossi i fallback di lettura da `.wikiforge/` in `state_root.py` e `procedures.py`; l'unico uso funzionale della vecchia radice è ora `scripts/migrate_state_roots.py`.
- `scripts/migrate_state_roots.py --status` segnala la presenza della radice legacy ed è richiamato in modo non fatale da `entrypoint.sh`; `Dockerfile` e `.dockerignore` non replicano più la vecchia radice.
- Nuova fixture anonimizzata `tests/fixtures/state_root_v3_legacy/` e test di migrazione/rollback con confronto SHA256 pre/post dei file migrati.
- Documentazione aggiornata: la radice è unica, il vecchio root è solo oggetto di migrazione esplicita.
- Verifica: `npm run verify` verde (608 test Node, 178 Python, 1 E2E, TS coverage 92.96%); `grep -rn "\.wikiforge/" src bin scripts --exclude-dir=__pycache__` vuoto; `git diff --check` verde.

### Contratto unico Node↔Python (Phase 93) — 2026-11-27

- Nuovo `scripts/export_python_openapi.py`: esporta deterministicamente lo schema FastAPI in `src/shared/api/generated/python.openapi.json` con supporto `--check`.
- Nuovo generatore `scripts/gen_python_api_client.mjs` e client tipizzato `src/shared/api/generated/pythonApi.generated.ts`; il proxy `/api/v1/graph/*` e la Config UI usano i tipi generati, senza `fetch` HTTP ad hoc verso Python.
- Protocolli di streaming condivisi: `src/shared/api/pythonStream.ts` e `src/backend/wikiforge/api/stream_protocol.py`, con fixture e test da entrambi i lati per frame SSE e JSON-lines del reasoning locale.
- Nuovi script `python-contract` / `python-contract:check`, inclusi in `npm run verify` e nella CI: rinominare un campo della risposta FastAPI fa fallire il gate.
- Verifica: `npm run verify` verde (TS coverage 93.07%); `git diff --check` verde.

### Retrieval ibrido e valutazione misurabile (Phase 94) — 2026-11-27

- Nuovo `Retriever` port in `src/backend/wikiforge/retrieval/` con BM25 incrementale, fusione RRF, espansione a 1 hop sul grafo e fallback deterministico; layer embeddings opzionale e disattivato di default (`[retrieval.embeddings].enabled=false`), senza nuove dipendenze.
- `scripts/retrieve.py` e l'adattatore Node in `src/backend/server/retrieval/` collegano `/consult`, `/search`, `/related` e Deep Research al port senza cambiare le shape delle risposte.
- Harness `tests/eval/`: 50 domande d'oro (30 IT, 20 EN), metriche recall@5 0.9875 (Δ +0.2500), MRR 0.9167 (Δ +0.2596), precisione citazioni 0.305 (Δ +0.0900) e abstention corretta 1.0; report `.wiki-forge/health/eval/latest.json` riassunto nell'Health Score.
- Nuovo script `eval:check` in `npm run verify` e nella CI: la modalità degrade fallisce il gate.
- Verifica: `npm run verify` verde (624 test Node, 193 Python, TS coverage 93.10%); `git diff --check` verde.

### Upload GGUF e attivazione locale dalla Config UI — 2026-11-26

- Nuove operazioni Admin `projects.gguf.list`, `uploadStart`, `uploadChunk`, `uploadFinalize` e `activate`: upload chunked base64 (512 KiB lato UI, sotto il limite JSON di 1 MiB del gateway; 8 MiB limite server, 16 GiB totali via API), validazione basename/magic/dimensione e registro SHA256 in `.wiki-forge/llm/models.json`.
- File finali in `models/`; l'attivazione aggiorna `[llm.local].enabled`, `[llm.local].model_path` e `[agent.llm].provider = "local"` nella config root e invalida il client LLM cacheato, senza riavvio.
- Config Manager: sezione **Local GGUF (CPU-only)** nella scheda LLM con elenco modelli, path attivo, caricamento e pulsante **Use**; tutti i call passano da `ApiStorage` e dal bus tipizzato.
- Baseline aggiornata: 111 route HTTP, 164 handler bus, 119 tool MCP, 32 gap noti invariati; test Node 604/604.
- Fix limite gateway: chunk UI ridotto a 512 KiB e condiviso via `src/shared/llm/gguf.ts`, con test di regressione sul limite JSON di 1 MiB.
- Nuova operazione Admin `projects.gguf.deactivate` e pulsante **Deactivate** nella Config UI: disabilita `[llm.local]`, azzera `model_path`, ripristina il provider precedente (o `opencode`) e invalida il client LLM cacheato senza riavvio Docker. Anche `projects.config.put` invalida il client, rendendo immediato il cambio manuale di provider.
- `WIKIFORGE_LLM_PROVIDER` forza il provider LLM per ambienti di test: l'E2E usa così il mock OpenCode anche quando la config di lavoro ha un GGUF attivo.

### Local CPU-only reasoning SLM — 2026-11-26

- Nuovo provider additivo `[llm.local]` con `llama-cpp-python` lazy, GGUF Q4_K_M, `n_gpu_layers = 0` e streaming token per token.
- Endpoint FastAPI `POST /api/v1/llm/reasoning/stream` con SSE `{"token", "is_thinking"}` e bridge JSON-lines `LlamaCppClient` per Chat Panel e Review Studio.
- System prompt e prompt di critica usano blocchi `<think>...</think>` già renderizzati come tracce collassabili dal frontend; i provider cloud restano invariati.
- Avvio Docker affidabile: build locale delle immagini con wheel CPU precompilata per `llama-cpp-python`, porta UI configurabile via `WIKIFORGE_UI_PORT`, controllo esplicito degli errori di Compose, worker/MCP sull'immagine Node e stato runtime ignorato da Git.

### Completamento del piano di disaccoppiamento architetturale (F0–F6) — 2026-11-25

- **Piano**: `docs/ARCHITECTURE_DECOUPLING_PLAN.md` passa da `In corso` a `Completata`; tutte le fasi 0–6 sono verificate e la baseline storica resta distinta dallo stato finale.
- **Manifest**: 105 route HTTP, 158 handler bus, 51 slash command catalogate (20 con case dedicato), 113 tool MCP, 32 gap noti. Non restano gap `route-without-bus` (`docs.openapi` e `docs.swagger` sono handler bus) e `manifest:check` fallisce se ne compare uno. Il manifest generato è il contratto runtime per CLI, descrittori MCP e OpenAPI, derivato da sorgenti route/contratti e definizioni MCP condivise senza import circolari.
- **Adapter**: CLI con exit code 0 ok, 2 validazione, 3 auth, 4 policy, 5 backend e HTTP 403 → 4; MCP standalone `bin/mcp.ts` via `npm run mcp`, con `wf mcp` che ne avvia il processo, quindi nessun adapter importa un altro adapter; UI con unica facciata `apiBus`, `ApiStorage` senza fallback `FileStorage`, dati del grafo solo dal `WikiGraphDto` del backend e fallback ai template canonici esplicito via `api:error`.
- **Enterprise e deploy**: audit comandi centralizzato, `CommandContext.principal` sempre presente sul dispatch del bus, sessioni locali persistite in `StateStore`, scheduler e worker embedded con lock a lease sullo stato, outbox approvals con relay in produzione, allowlist env per i subprocess, container non-root e dipendenza `@opentelemetry/api` dichiarata; Render serve la SPA buildata dalla API Node con health `/api/healthz`, nessuna `VITE_*` a runtime, nessun default `admin/admin`, directory di stato configurata e processo singolo via `bin/render-start.sh`.
- **Correzioni post-audit**: il bus assegna `PROCESS_PRINCIPAL` ai dispatch non-HTTP; `UserStore` usa `WIKIFORGE_STATE_DIR` e su `StateConflictError` conserva le sessioni scritte da altre istanze; il worker avvia il relay delle approvals solo dopo aver ottenuto il lease e si ferma quando il lease viene perso; lo scheduler embedded avvia lo stesso relay nel deploy single-process; le allowlist env filtrano anche `extraEnv` e i subprocess non ereditano `process.env`.
- **Verifica finale**: `npm run typecheck`, `npm run manifest:check`, `npm run build`, `docker compose config --quiet` e `git diff --check` verdi; `npm test` 593/593 con venv Python da `requirements.txt` e `pytest tests/python/test_semantic_engine.py -q` 6/6. Senza dipendenze Python restano 2 failure noti (`graphRoutes`, `rdflib`): il venv è obbligatorio.

### Permessi utente e UI modulare/personalizzabile (F0–F6)

- **Piano**: nuovo `docs/USER_PERMISSIONS_UIUX_PLAN.md` con audit F0, route F1/F2, pipeline frontend F3, catalogo pannelli F4, UX utenti F5 e gate F6; registro di avanzamento compilato a ogni step.
- **API additive**: `GET /api/ui/access`, `GET /api/ui/preferences`, `PUT /api/ui/preferences` dichiarate in `contracts.ts`/`endpoints.ts` e servite da `UiModule` con ruolo minimo Reader; nuova azione `global:customize`. Nessun envelope, metodo pubblico o contratto esistente è stato rotto.
- **Preferenze per utente**: `UiPreferencesStore` scrive in `.wiki-forge/ui-preferences.json` con chiave SHA-256 derivata da `source:actor`, scrittura atomica, normalizzazione difensiva e file corrotto gestito. Il server ignora `actor`/`roles` inviati dal client; le preferenze non ampliano mai i permessi.
- **Frontend**: `ui.access` e preferenze caricate all'avvio per le identità managed tramite `apiBus`; 403 → fallback dai ruoli di `auth.me`, legacy mode invariato. `appStore` è l'unico stato UI; il filtro RBAC è applicato dopo il merge. Nessun `fetch` diretto aggiunto.
- **Personalizza UI**: modale con pannelli da `UI_PANELS` (editor essenziale), pin della barra, densità e scorciatoie effettive; il pulsante è dentro `renderMenu()` per preservare la toolbar storica. Selettore lingua che aggiorna anche la preferenza `language`.
- **Gestione utenti**: descrizioni dei quattro ruoli e anteprima capacità derivata da `ACTION_MIN_ROLE`; l'account corrente (`source: local`, `human:<username>`) non può essere modificato, disattivato o eliminato, anche dopo un cambio identità. Messaggi IT/EN allineati e nessun dialogo nativo nuovo.
- **Documentazione/gate**: `ROADMAP.md`, `USER_GUIDE.md`, help `ui-personalizzazione.md`, `OPENAPI.md`, `TECHNICAL_ARCHITECTURE.md`, `README.md` e proiezione wiki aggiornati; conteggio OpenAPI riallineato al catalogo reale (104 endpoint / 99 comandi su bus; il piano prevedeva 98 sulla baseline documentale storica di 95).
- **Pulizia workspace**: rimosse le cartelle `tmp-*/` residue di debug e di run interrotti dei test graph/C4 (`tmp-c4-debug2-*`, `tmp-c4-debug3-*`, `tmp-graph-routes-*`). Erano ignorate da Git e vuote tranne la sottocartella `wiki`; la suite `graphRoutes` già ripulisca i propri temporary directory al termine.

### Utenti server-side e UI Focus/Developer

- **Backend**: nuovo `UserStore` con account persistenti in `.wiki-forge/users.json`, password hashata con `scrypt`, sessioni opache con TTL, bootstrap Admin via `WIKIFORGE_ADMIN_USERNAME`/`WIKIFORGE_ADMIN_PASSWORD` e guardia sull'ultimo Admin attivo. I ruoli canonici restano `Reader`, `Contributor`, `KnowledgeEngineer`, `Admin`.
- **API**: nuove route tipizzate `POST /api/auth/login`, `GET /api/users`, `POST /api/users`, `PATCH /api/users/:id` e `DELETE /api/users/:id` nel catalogo dichiarativo; `auth.me` espone `source: local` e `userStoreConfigured` in modo additivo. Nessun envelope o metodo pubblico esistente è stato rotto.
- **Autorizzazione**: `auth.login` resta pubblico e fuori dal gate RBAC; `users.*` richiede Admin. I principal locali sono applicati anche con `enable_rbac=false`, quindi la gestione utenti non dipende dal solo token condiviso. Il Bearer locale passa dalla verifica HTTP al contesto del bus senza fidarsi di campi del body.
- **UI**: Focus Mode mostra solo brand, modalità, progetto, lingua, Wiki-Forge Docs, viste File/Editor/Note/Grafo/Divisione, Progetti/Ricerca/Studio/Chat e le azioni `Carica`, `Compila`, `Chiedi`; il menu `⋯` e gli strumenti sviluppatore sono nascosti. Developer Mode riabilita tutto e offre la modale **Gestione utenti** (CRUD con ruoli e stato attivo) plus sign-in locale/IdP, con accesso via `apiBus` e zero `fetch(` nei componenti.
- **Verifica**: 495 test Node (495 pass), 154 test Python, 6 test legacy, typecheck, build, registry/docs sync, OKF lint e `git diff --check` verdi. `auto_apply=false`, nessun contract break e registry SSOT a 29 script invariati.

### Audit post-23/23 — indurimento A4/A5, B7, C2/C4

- **A4**: la rivalidazione usa davvero `okf_lint + shacl + cq_validator`; nuovo CLI `shacl_validator.py` con exit 0/1, finding strutturato su fallimento pre/post in `.wiki-forge/autonomy-findings.jsonl`, allowlist estesa a script/percorsi/finding-kind e wiring dell'engine solo dopo job riusciti. `auto_apply=false` e default `off` invariati.
- **A5**: fixture letterale con 3 orfani → 3 riparazioni, secondo giro a 0 finding e `okf_lint.py --json` con `status: success`.
- **B7**: `GET /api/auth/me` senza credenziali resta pubblica anche con ACL restrittivi; commenti B2/B3 e conteggio test allineati.
- **C2/C4**: checkpoint hash/revisione persistito in `.wiki-forge/graph-sync-state/` tra invocazioni; contratto TS `graph.reconcile` allineato a `skippedEvents`; commenti e conteggi corretti.
- **Verifica**: 488 test Node (488 pass), 154 test Python, 6 test legacy, typecheck, build, registry/docs sync, OKF lint e `git diff --check` verdi. Nessun endpoint, envelope o metodo pubblico modificato; registry SSOT resta a 29 script.

### Q1–Q2 2027 — Piano incrementale (studio)

- **Studio completo dei tre pilastri**: L4 Fully-Autonomous (~2.5/5), RBAC multi-utente (~1/5), Neo4j bidirezionale (~0.5/5), con evidenze puntuali su codice, config e test esistenti.
- **Nuovo piano vivo** `docs/ROADMAP_Q1_Q2_2027_PLAN.md` (poi confluito in `ROADMAP.md`): 23 step (A0–A5 autonomia, B0–B7 RBAC, C0–C8 Neo4j), ognuno con obiettivo, modifiche, criteri di accettazione, test di verifica e grado atteso; tabella di avanzamento e registro aggiornamenti da compilare a ogni step.
- **Gate L4 e sicurezza**: correzione obbligatoria del parsing di `cq_gaps` in `health.py` (A0) prima di qualunque autonomia; proposta di modalità `off | propose | bounded` con allowlist, rivalidazione, snapshot e rollback, poi approvata e attuata in A4/A5 senza mai attivare `auto_apply=true`.
- **Dipendenze esplicite**: `A4 ⟵ A0, A3, B5, C6`; `C4 ⟵ B4` (nessun endpoint Cypher prima della chiusura del bypass del proxy graph); provenance server-trusted (`human:<id>` / `process:<id>`) prima della riconciliazione automatica.
- **Documentazione**: puntatori in `docs/ROADMAP.md`, indice `docs/README.md` (29 file), `ROADMAP.md` (task 85) e proiezione wiki rigenerata. Nessuna API, envelope o metodo pubblico modificato.

### A0 — Gate L4 veritiero

- **Parsing corretto**: `health.py` riconosce le etichette reali di `cq_validator.py` (`Uncovered (Knowledge Gaps): N` nella sintesi, `Scoperte (knowledge gap)` nelle righe di dettaglio, più i legacy `Unanswered`/`[FAILED]`). La riga di sintesi è autoritativa; in assenza si contano le righe di dettaglio, case-insensitive e indipendenti dall'emoji. Il campo `cq_gaps` e l'envelope REST restano invariati.
- **Effetto sul gate**: con gap reali il livello L4 non è più raggiungibile, viene proposta l'azione `ke.validate-cq` e l'health score viene penalizzato; con report pulito il gate può arrivare a L4.
- **Test**: nuovo `tests/python/test_health_gate.py` (8 test, incluso uno generato con il vero `generate_report()` di `cq_validator.py`); 73 test Python totali verdi. Grado L4 aggiornato da ~2.5 a ~3.0/5 nel piano vivo.

### A1 — Modello `Finding` unificato (solo lettura)

- **Modello condiviso**: nuovo `src/backend/wikiforge/core/findings.py` con dataclass `Finding` immutabile (`findingId`, `kind`, `confidence`, `evidence`, `targetPath`, `proposedAction`), costruttore validato `make_finding()` (4 kind ammessi, confidence 0–1, proposedAction ed evidence non vuote), `findings_envelope()` e `print_findings()`. Schema unico `wikiforge.finding/v1`.
- **ID deterministici**: `<kind>-<slug>-<sha256[:12]>` calcolato su evidence canonica ordinata e de-duplicata più `target=` e `action=`, quindi indipendente dall'ordine di iterazione del detector (filesystem, set, archi networkx). Due run consecutivi producono gli stessi ID.
- **Adattatori read-only**: `cq_validator.py`, `graph_analytics.py`, `odp_suggester.py` e `okf_lint.py` espongono il flag additivo `--findings`, che stampa l'envelope unico e ritorna prima di qualunque scrittura. `cq_validator` non genera il report in questa modalità; `--json` e l'output testuale restano byte-identici, nessuna classe di sicurezza o parametro del registry cambia. Il modello è importato in modo lazy (`okf_common.load_findings_api()`) per non rompere gli embedder che copiano solo `scripts/`. Corretta la docstring di `odp_suggester.py` che citava un inesistente `--write`.
- **Verifica**: `tests/python/test_findings.py` (4 test: schema unico, validazione, determinismo/order-independence, snapshot dell'albero su due run dei quattro comandi); 91 test Python verdi, suite Node verde, `gen_script_registry.py --check` verde (29 script invariati). Gradi A2 3.5, A3 3, L4 ~3.2/5.

### A2 — Eventi F6 persistenti e dedupe sul disco

- **Coda su disco**: nuovo `src/backend/server/scheduler/eventQueue.ts`, una JSONL in `<root>/.wiki-forge/event-queue.jsonl` con record `id`, `jobId`, `project`, `event`, `enqueuedAt`, `fireAt`, `state`. Append sincrona in `enqueue()` (il publish è un hook sincrono), riscrittura atomica via file temporaneo + rename per `reschedule()`/`markConsumed()`, righe corrotte skippate senza rompere le altre. Nessuna esecuzione di job: la coda registra solo cosa è pending e cosa è già stato consumato.
- **Bus rinforzato**: `EventTriggerBus` accetta l'opzione additiva `queue`. Ogni evento subscribed viene persistito come `pending`; il duplicato per path non crea un secondo record ma riavvia il quiet period dell'intero bucket; `restore()` ricostruisce i bucket all'avvio con delay `max(0, fireAt - now)`, quindi un evento accodato prima del restart viene consumato dopo anche se la finestra è scaduta; `fire()` marca `consumed` **prima** di invocare `onTrigger`, impedendo replay. `cancelJob()` chiude i record del job rimosso, `stop()` li lascia pending di proposito per il riavvio successivo.
- **Emitter API**: in `agentServer.ts` il bus usa la coda persistente; `note.modified` viene pubblicato dopo il salvataggio di una nota esistente con contenuto effettivamente cambiato e dopo `applyWikiEdit`, `note.deleted` dopo la soft-delete di un file `.md`. `publishNoteCreated` e la sorgente `watcher` restano invariati.
- **Verifica**: 3 nuovi test in `tests/eventTriggers.test.ts` (nuovi tipi supportati, restart con consumo una sola volta, duplicato post-restart senza doppio record) e 2 in `tests/agentScheduleF5F6.test.ts` (evento in coda prima del restart consumato dopo, write-hook API che generano `note.modified`/`note.deleted`). Suite Node 434 test (433 pass + 1 skip pre-esistente); 9 job, step F5/F6 e `auto_apply=false` invariati, nessun endpoint o envelope cambiato. Gradi A1 4, L4 ~3.4/5.

### A3 — Finding → changeset proposti (`propose`)

- **Ponte read-only→proposta**: nuovo `src/backend/server/findingChangeset.ts` valida l'envelope A1 `wikiforge.finding/v1` (schema, `count`, kind, confidence, evidence non vuota, targetPath, proposedAction) e converte ogni `Finding` in input per `changesetStore.stage()`. Il contesto del finding viene copiato nel changeset (`finding`), insieme a rationale e sources derivati dalle evidenze; lo staging è idempotente (uno changeset per `findingId`, i già presenti sono riportati come `skipped`). Una nota Markdown esistente riceve una sezione proposta con `requireOriginal: true`; un target mancante diventa una nota OKF sotto `wiki/proposte/`.
- **Applicazione governata**: `ChangesetStore` ha campi additivi (`finding`, `requireOriginal`, `snapshotId`, `rolled_back_at`, `rolled_back_by`), un hook `snapshot` opzionale e `rollback()`. L'apply rifiuta i changeset stale (byte cambiati dopo lo staging), scrive solo dopo approvazione umana e lascia uno snapshot pre-write con reason che cita il changeset; il rollback ripristina i byte originali o rimuove in trash il file creato. Il reject non scrive nulla.
- **Review Studio**: quinta tab **Proposte** che mostra id, kind, confidenza, target, azione proposta, evidenze e rationale dei finding staged. Legge tramite `listReviewProposals()` in `ApiStorage`, che usa la route tipizzata `changesets.list` dell'`apiBus`: zero `fetch` diretti nella UI. Nessun endpoint, envelope o metodo pubblico esistente è stato cambiato (solo aggiunte additive); la modalità `propose` resta default finché A4 non è approvato e `auto_apply` non viene attivato.
- **Verifica**: 6 test in `tests/findingChangeset.test.ts` (validazione envelope, nessun file scritto prima di apply, approve → file + snapshot, rollback → byte originali, reject senza scritture, stale rifiutato, idempotenza) e 1 in `tests/reviewProposals.test.ts` (render della tab via apiBus). Suite Node 441 test (440 pass + 1 skip pre-esistente); gradi A3 3.5, A4 3, A5 4.5, L4 ~3.6/5.

### B7 — UI identità via solo transport tipizzato

- **Nuova route additiva**: `GET /api/auth/me` dichiarata in `src/shared/api/contracts.ts` (operationId `auth.me`, schema `AuthIdentity`, DTO `AuthIdentityDto`). È pubblica per la scoperta anonima (`authenticated=false`, `idpConfigured=true`), ma un Bearer *fornito e invalido* viene respinto con l'envelope 401 esatto di B0 prima del dispatch. Nessun endpoint, metodo pubblico o envelope esistente modificato; i 5 endpoint gateway-only restano invariati.
- **Sessione tipizzata**: `createApiClient()` accetta `getBearerToken` separato dal legacy `getToken`: il primo emette `Authorization: Bearer <token>` solo quando lo slice additivo `auth` dell'app-store contiene un token; il secondo continua a inviare `X-WikiForge-Token`. Zero `fetch(` nei componenti UI; bus e `ApiStorage` condividono la stessa sorgente.
- **UI**: header con chip identità/roles, form sign-in e sign-out solo quando il server segnala un IdP; azioni `global:changesets`/`config`/`wizard` (Admin) e `global:keWorkbench` (KnowledgeEngineer) gated solo per identità IdP verificate. In legacy mode non viene renderizzato alcun markup aggiuntivo.
- **Provenance strict**: Review Studio e KE Workbench usano l'attore restituito dal server al posto di `localStorage['wiki-forge:reviewer']` e di `'utente workbench'`; il token viene persistito in `wiki-forge:auth-token` e l'identità viene sempre ri-risolta via `auth.me` all'avvio.
- **Verifica**: 11 test in `tests/authUi.test.ts` + 4 assert in `tests/openapi.test.ts`; suite Node 429 test (428 pass + 1 skip pre-esistente), Python 87 pass, typecheck e build verdi. Grado B5 5, RBAC 5/5: pilastro RBAC completato.

### B6 — Adapter IdP pluggabili (OIDC / SAML / OAuth2)

- **Opt-in rigoroso**: l'adapter viene costruito solo con `enterprise.enable_rbac=true` **e** `[enterprise.auth].provider` valorizzato (`oidc`, `saml`, `oauth2`). Senza provider, o con RBAC spento, il percorso B0–B5 resta byte-identico: nessuna rete, nessuna nuova route, envelope 401 e docs pubblici invariati.
- **Provider**: nuovo `src/backend/server/auth/idp.ts`. OIDC verifica JWT RS256/384/512 con discovery/JWKS iniettati, issuer/audience/exp/nbf e firma; SAML 2.0 carica metadata e delega la validazione dell'assertion a un verifier iniettato; OAuth2 authorization-code usa uno scambio iniettato e verifica l'`id_token` con lo stesso percorso OIDC. Tutte le dipendenze di rete sono injection point: i test girano con IdP mockati e zero chiamate esterne.
- **Principal e ruoli**: il claim attore (default `sub`) passa dalla grammatica canonica B5, i ruoli/gruppi vengono tradotti da `[enterprise.auth.roleMap]` e filtrati sui ruoli canonici. I ruoli IdP alimentano direttamente la matrice B3; un principal IdP senza ruoli mappati **non** eredita più l'ACL del service account. Il token condiviso resta accettato come `process:api-token`.
- **AutenticazioneHTTP**: `bearerTokenFromRequest()` separa il Bearer IdP dal token condiviso; un Bearer invalido (audience/expiry/firma) dà sempre 401 con l'envelope esatto di B0 e nessun dispatch, anche se è presente un token condiviso valido. CORS e documentazione restano pubblici.
- **Config**: `RbacAuthConfig`, `config_schema.py` e le 3 config dichiarano i nuovi campi `provider`, `clientId`, `authorizationUrl`, `tokenUrl`, `actorClaim`, `rolesClaim`, `roleMap`; i valori restano commentati e `enable_rbac=false`.
- **Verifica**: 10 test Node in `tests/idp.test.ts` (10/10 verdi, zero rete); suite Node 418 pass + 1 skip pre-esistente, Python 87 pass, typecheck e build verdi. Gradi B1 5, B2 5, RBAC complessivo ~4.5; la UI identità resta a B7.

### B5 — Provenance vincolata al Principal (dual-mode)

- **Grammatica condivisa**: nuovi `src/backend/server/auth/actor.ts` e `scripts/actor_provenance.py` mirror TS/Python della regex OKF (`human:<id>`, `process:<id>`, `<producer>/<version>`). `okf_lint.py`, `promote_doc_answer.py` e `program_change_common.py` la riusano; i messaggi di errore e i default human-only restano invariati.
- **Strict mode**: con `enterprise.enable_rbac=true` ogni scrittura di provenance ignora `reviewer`/`user`/`actor` del body e usa il `Principal` server-derived. Verify (`recordHumanVerification`, `/verify`, Review Studio), decisioni F6 (`decidedBy`/`approvedBy`, audit `actor`, `--reviewer` injection) e changeset (`actor`, `applied_by`, `rejected_by` additivi) sono allineati. Un principal non umano può aggiornare `verified` ma non promuovere a `status: stable`: la risposta è `stable-requires-human-actor`, come richiesto dalla Rule 3 dell'ontologia.
- **F6 process actor**: `wiki_program_change_apply.py` accetta `--allow-process-actor` solo quando iniettato da `decideApproval()`; il flag è rimosso da `withoutApprovalFlags()` insieme a `--confirm`/`--reviewer`, quindi non può arrivare dai job generici. La SSOT Python (`script_schema.py`), il registry TS e `docs/SCRIPT_AUTOMATION_REFERENCE.md` sono stati rigenerati.
- **Legacy invariato**: con `enable_rbac=false` il reviewer grezzo resta quello di B0 e i changeset non contengono campi di provenance additivi. Endpoint, envelope e metodi pubblici invariati.
- **Verifica**: 10 test Node in `tests/provenance.test.ts` e 4 Python in `tests/python/test_provenance.py`; suite Node 408 pass + 1 skip pre-esistente, Python 87 pass, typecheck e build verdi. Grado provenance 3 → 4.5, RBAC complessivo ~3.5; la piena identità resta a B6.

### B4 — Chiusura dei bypass auth

- **Verifica token unificata**: nuovo `auth/apiToken.ts` con `verifyApiToken()` (confronto SHA-256 + `timingSafeEqual`, sicuro anche per valori corti/mancanti) e `apiTokenFromRequest()` (`X-WikiForge-Token` anche ripetuto, `Authorization: Bearer`, bare token; `Bearer` senza valore non diventa un token). `validateApiToken()` usa questo modulo per ogni ingresso.
- **Ordine di autenticazione**: in `handleRequest()` CORS/`OPTIONS` e la documentazione restano pubblici, poi il token viene verificato **prima** del proxy FastAPI. Con token configurato `/api/v1/graph/{sync,validate,rag}` senza token o con token errato risponde 401 con l'envelope esatto di B0; con token valido raggiunge l'upstream (502 se irraggiungibile). Senza token configurato il comportamento del proxy resta invariato e il preflight graph risponde 204.
- **OpenAPI**: corretto il drift `WIKIFORGE_TOKEN` → `WIKIFORGE_API_TOKEN` nella descrizione generata e in `docs/OPENAPI.md`; la characterization asserisce la presenza del nome corretto e l'assenza di quello vecchio.
- **Verifica**: 9 nuovi test in `tests/apiToken.test.ts` e 4 nuovi in `tests/authCharacterization.test.ts` (401 sui tre route graph, proxy con token valido, proxy senza token configurato, preflight pubblico); suite Node 398 pass + 1 skip pre-esistente, typecheck e build verdi. Endpoint, envelope e metodi pubblici invariati. Grado B1 2 → 4.5, RBAC complessivo ~3/5. Dipendenza `C4 ⟵ B4` sbloccata.

### B3 — Gate RBAC opt-in via middleware del bus

- **Policy**: nuovo `auth/rbacMiddleware.ts` con `OPERATION_ROLES` (mappa esplicita di tutti gli 84 comandi registrati → Reader/Contributor/KnowledgeEngineer/Admin; comandi sconosciuti → Admin, fail closed), `ROLE_RANK`, `decideRbac()` e `createRbacMiddleware()`. Le chiavi `projectAcls["progetto/cartella"]` restringono i ruoli per cartella (prefix matching, chiave più lunga vince); `loadRbacConfigSync()` e `rolesForScope()` estendono il lettore B2.
- **Attivazione**: `AgentServer` installa il middleware in costruzione. Con `enable_rbac=false` è un no-op su ogni dispatch: nessun processo esterno, nessuna connessione, envelope e status code invariati (B0 resta 8/8). Con il flag acceso la decisione `{ allowed, roles, requiredRole, visibleProjects }` è esposta in `CommandContext.rbac` senza mutare i payload.
- **Negazione e filtri**: il rifiuto usa `error(..., 403)`, quindi lo stesso envelope `{ success: false, error }`. `projects.list` e `schedule.approvals` filtrano per `visibleProjects`; `ApprovalStore.list()` accetta un `project` opzionale additivo e `schedule.approvals` accetta `?project=`.
- **Verifica**: 28 nuovi test in `tests/rbacMiddleware.test.ts` — tabella 4 ruoli × comandi rappresentativi, ACL di cartella, unknown fail-closed, 403 HTTP esatto, enumerazione cross-project vuota, approvazioni per progetto e completezza della mappa sui 84 comandi. Test B2 adattato: con ACL piena i 200/401/docs restano invariati; suite Node 386 pass + 1 skip pre-esistente. Gradi B2 1 → 3.5, B3 2.5 → 4, RBAC complessivo ~3/5.

### B2 — Config RBAC e catalogo ruoli (inerte)

- **Schema**: `config_schema.py` estende `[enterprise]` con `auth` (issuer, audience, jwksUrl, samlMetadataUrl), `roles` e `projectAcls`, mantenendo la validazione come fonte di verità.
- **Configurazione**: `config/config.toml`, `projects/tesi/config.toml` e `projects/wikiforge/config.toml` dichiarano i quattro ruoli canonici (Reader, Contributor, KnowledgeEngineer, Admin) con permessi e ACL per `default`/`tesi`/`wikiforge`. `[enterprise.auth]` resta commentato fino all'adapter IdP (B6) e `enable_rbac` resta `false`.
- **Lettore Node**: nuovo `auth/rbacConfig.ts` con `loadRbacConfig()`, `normalizeRbacConfig()`, `rolesForProject()` e `defaultRbacConfig()`; usa `smol-toml`, preferisce `config/config.toml`, tollera il file assente con i quattro ruoli di default.
- **Inerzia verificata**: 4 nuovi test Python (22 totali nello schema config) e 6 test Node in `tests/rbacConfig.test.ts`, incluso il caso `enable_rbac=true` che lascia invariati 200/401/docs. Nessun middleware o controllo permessi: B3 introduce il gate, B6 l'IdP. Suite Node 358 pass + 1 skip. Gradi B1 1.5 → 2, B2 0 → 1.

### B1 — Principal derivato dal server (additivo, senza enforcement)

- **Nuovo contratto interno**: `Principal { actor, roles, source }` in `bus/messageBus.ts`, aggiunto come campo opzionale di `CommandContext`. Nuovo modulo `auth/principal.ts` con `deriveRequestPrincipal()` e l'attore canonico `process:api-token` per la legacy mode (nessun IdP, `source: 'legacy-token'`, ruoli vuoti).
- **Popolamento**: `AgentServer.dispatchApiCommand()` deriva il principal esclusivamente dalla richiesta verificata, dopo il controllo del token. Il campo `principal` eventualmente presente nel body viene rimosso prima del dispatch; `reviewer`/`user`/`actor` restano invariati ma non possono sovrascrivere `context.principal`. I caller non-HTTP (CLI, scheduler, test) continuano a non avere principal.
- **Nessun cambiamento di comportamento**: envelope, status code, endpoint e metodi pubblici invariati; B0 resta 8/8. 6 nuovi test in `tests/principal.test.ts`; suite Node 352 pass + 1 skip pre-esistente. Grado B1 da 0.5 a 1.5/5. L'enforcement resta disattivato fino a B3/B5 dietro `enable_rbac`.

### C0 — Configurazione Neo4j dichiarativa e inerte

- **Configurazione**: nuova sezione `[neo4j]` in `config/config.toml`, `projects/tesi/config.toml` e `projects/wikiforge/config.toml` con `enabled = false`, `uri`, `user`, `passwordEnv` (nome della variabile d'ambiente, mai la password), `database`, `tls` e la tabella `projects` per il mapping per progetto. Aggiunto lo schema corrispondente in `config_schema.py` come fonte di verità.
- **Dipendenze**: `neo4j>=5.26,<6.0` vincolato e `networkx>=3.4,<4.0` aggiunto a `requirements.txt` (usato da `graph_analytics.py`).
- **Inerzia verificata**: nessun modulo importa il driver, nessuna connessione a startup; la validazione config resta un parsing TOML puro. 6 nuovi test in `tests/python/test_config_schema.py` (18 totali in quel file, 79 nella suite Python). Nessun endpoint, envelope o metodo pubblico modificato. Grado Neo4j da ~0.5 a ~0.65/5.

### C1 — Client Neo4j con dependency injection

- **Client**: nuovo `src/backend/wikiforge/semantics/neo4j_client.py`. `Neo4jConfig` è una dataclass frozen che non memorizza mai la password (legge solo la variabile d'ambiente nominata da `passwordEnv`); `from_config()` legge la tabella `[neo4j]` o la config repository, `from_env()` è opt-in (`NEO4J_ENABLED`, default `false`), con risoluzione del database per progetto e upgrade TLS dello schema URI (`bolt://` → `bolt+s://`, `neo4j://` → `neo4j+s://`).
- **Ciclo di vita**: `Neo4jClient.connect()` crea il driver una sola volta e restituisce `None` senza rete quando è disabilitato o la password manca; `verify_connectivity()` restituisce `False` senza sollevare su database irraggiungibile; `session()` è un comodo accesso per la sincronizzazione C2; `close()` è idempotente. Il driver reale viene importato solo nel factory di default: il modulo si importa anche senza `neo4j` installato. `driver_factory` permette di iniettare un fake in test.
- **Compatibilità**: `graph_watcher.py` e `graph_rag_pipeline.py` accettano un nuovo parametro opzionale `neo4j_client`; le firme esistenti e i chiamanti attuali restano invariati e il watcher preferisce il driver del client quando disponibile.
- **Verifica**: 9 test in `tests/python/test_neo4j_client.py` (import senza driver né socket, config/env, TLS, no-op disabilitato e senza password, connect/verify/close con fake, errore di verifica inghiottito, compatibilità costruttori in subprocess con `watchdog` stub); 100 test Python verdi. Nessun endpoint, envelope o metodo pubblico esistente cambiato. Gradi C1 2.5, Neo4j ~0.8/5.

### C2 — Sync vault → Neo4j reale e idempotente

- **MERGE parametrizzato**: `graph_watcher.py` emette un'unica statement per nota con `$id`, `$title`, `$content`, `$hash`, `$revision` e metadata `wf:source/origin/contentHash/lastModified/revision`, eseguita con un `session.run()` dedicato. Nessun valore è interpolato nella stringa Cypher.
- **Idempotenza**: hash SHA-256 del contenuto e contatore `wf:revision`; una nota invariata non produce scritture né eventi, una modifica incrementa la revisione.
- **Delete e rename**: `on_deleted()` usa lo stesso `base_parser.slugify()` annidato del parser (es. `folder/sub/nested.md` → `folder-sub-nested`) in una `MATCH … DETACH DELETE $id` parametrizzata; `on_moved()` combina delete + MERGE con un solo paio di eventi e il debounce evita il doppio trigger watchdog.
- **Eventi e compatibilità**: nuovo `on_event` strutturato `{"event":"graph.changed","origin":"vault","path":…,"id":…,"revision":…,"action":…}`; il legacy `on_change_callback(action, path)` mantiene la firma e l'azione maiuscola. Senza driver non ci sono scritture Cypher ma i callback restano attivi; il client C1 viene connesso in modo lazy e un client disabilitato rimane un no-op. La CLI `--project <id>` risolve `projects/<id>/wiki`.
- **Verifica**: 9 test in `tests/python/test_graph_watcher_neo4j.py` (replica invariata delle righe 15–35 del test legacy, un MERGE per nota, no-op su hash invariato, revision, delete annidato, move, callback strutturati, forwarding e `--project`, errore driver inghiottito); 109 test Python e 441 Node (440 pass + 1 skip pre-esistente). Nessun endpoint, envelope o metodo pubblico esistente cambiato. Gradi C2 3.5, Neo4j ~1.2/5.

### C3 — Cypher live read-only

- **Servizio read-only**: nuovo `src/backend/wikiforge/semantics/neo4j_query.py`. `Neo4jQueryService.execute_read(cypher, params, project_id)` accetta solo una statement `MATCH/RETURN` (commenti e letterali vengono rimossi prima del controllo), passa i valori sempre come mappa parametrica, applica timeout (default 5 s), `LIMIT` di righe (default 100) e risolve `project_id` nel database configurato. Scritture, procedure, multi-statement e `RETURN` mancante sollevano `ReadOnlyViolation`; gli errori del driver sono avvolti in `QueryExecutionError`. Nessun import del driver: la connessione resta al client C1.
- **Pipeline esplicita**: `generate_cypher_node()` emette `WHERE any(e IN $entities …)` con `cypher_params` dedicati, senza interpolare le entità né iniettare il contesto errore come commento. `execute_cypher_node()` scrive sempre `mode` nello stato: `"live"` solo con driver configurato, `"mock"` altrimenti; richiedere `"live"` senza driver dà `error_type="query_mode"` e non scende mai silenziosamente ai fixture. I vecchi fixture mock restano invariati e sono usati solo in modalità mock.
- **Documentazione**: `docs/GRAPH_RAG.md` descrive il servizio read-only, i modi espliciti e i limiti di sicurezza; rimossi i commenti che parlavano di ricerca vettoriale Neo4j nativa o di traversal live dove in realtà sono fixture statiche.
- **Verifica**: 19 test in `tests/python/test_graph_rag_live.py` (whitelist, letterali/commenti, binding+timeout+LIMIT+database, cap righe, errori driver, pipeline live/mock, rifiuto scritture, query generata parametrizzata) e 5 test legacy in `tests/test_graph_rag.py` verdi in modalità mock esplicita; 128 test Python totali, 441 Node invariati. Nessun endpoint, envelope o metodo pubblico esistente cambiato. Gradi C4 3, Neo4j ~1.6/5.

### C4 — Route Neo4j dichiarative da TypeScript

- **Tre route additive**: `POST /api/v1/graph/cypher`, `POST /api/v1/graph/sync/neo4j` e `GET /api/v1/graph/status` sono dichiarate in `contracts.ts` con schemi e flag `projectScoped`, tipizzate in `endpoints.ts` (`IsExact` verde) e servite da tre nuovi handler di `GraphModule`. OpenAPI passa a **93 endpoint / 88 comandi su bus**; `GraphModule` gestisce 5 comandi. Nessun endpoint, envelope o metodo pubblico di `AgentServer` è stato modificato e il frontend continua a usare solo il client tipizzato.
- **Adattore Python**: nuovo `src/backend/wikiforge/semantics/neo4j_api_tool.py` con sottocomandi `status|query|sync`. `status` è puramente dichiarativo (nessun `connect()`); `query` valida la query read-only C3 prima di usare il driver, passa i parametri come mappa con timeout/LIMIT e restituisce `mode` esplicito `live`/`mock`; `sync` scansiona `projects/<id>/wiki` con l'handler C2 e non scrive mai file nel vault. Gli errori sono tipizzati (`read_only_violation`, `validation_error`, `invalid_request`, `query_execution_error`) e il gateway li traduce nello status HTTP mantenendo l'envelope `{ success, ... }`.
- **Robustezza e sicurezza**: `pythonTool.ts` accetta `stdin` opzionale e gestisce gli errori di spawn senza crashare il gateway; `graph_watcher.py` importa `watchdog` in modo lazy (installazioni senza dipendenza restano utilizzabili via API) ed espone `sync_note()` con la stessa logica idempotente degli eventi. Il gate B4 protegge le nuove route con l'envelope 401 esatto; i ruoli RBAC sono espliciti (Reader per query/status, Contributor per sync). I tre proxy FastAPI `/api/v1/graph/sync|validate|rag` restano byte-compatibili e raggiungibili con token valido.
- **Verifica**: 5 test in `tests/graphRoutes.test.ts` (OpenAPI, 401 B0, proxy legacy, route autenticate, ruoli/bus) e 11 test in `tests/python/test_neo4j_api_tool.py` (fake driver, zero rete, nessuna scrittura vault); 446 test Node totali (445 pass + 1 skip pre-esistente), 139 test Python, test legacy graph-watcher e GraphRAG invariati. Gradi C4 4, C1 3.5, Neo4j ~1.9/5.

### C5 — Reverse sync DB → vault via changeset

- **Reconciler read-only**: nuovo `src/backend/wikiforge/semantics/neo4j_reconciler.py`. Esegue una sola query C3 parametrizzata (`wf:revision > $checkpoint`, `LIMIT`, timeout) e restituisce un envelope `wikiforge.neo4j-reconcile/v1` con proposals o conflicts. Ogni proposal contiene il path vault, l'id deterministica `neo4j-<id>-r<revision>`, il contenuto Markdown con frontmatter OKF (`title`, `type`, `tags`, `wf.origin/revision/hash`) e la provenance attesa. Un hash locale diverso da `wf:baseHash` produce un conflict e **zero proposte**: nessuna sovrascrittura.
- **Metadati C2 additivi**: `graph_watcher.py` scrive anche `wf:path` e `wf:baseHash` usando lo stesso MERGE parametrizzato; il callback legacy, gli eventi strutturati, l'idempotenza per hash e le firme pubbliche restano invariati. `neo4j_api_tool.py` aggiunge il sottocomando `reconcile` con input JSON su stdin (`checkpoint`, `confirmDestructive` opzionale) e risposta `{ success, ... }`; in modalità mock non crea alcun client/driver.
- **Ponte Node e provenance**: `src/backend/server/neo4jReverseSync.ts` valida l'envelope, stagea nel `ChangesetStore` esistente con `actor: process:neo4j-reconciler` (grammatica B5), `requireOriginal`, `sources` e finding deduce; dedupe per revisione, checkpoint persistente in `.wiki-forge/neo4j-reconciler.json` avanzato solo senza conflitti. Nessun file vault viene toccato prima di `changesets.apply`: approve/resto mantengono snapshot e rollback. `agent.confirm_destructive=true` resta un obbligo di revisione umana, non un auto-apply.
- **Correzione C3**: `validate_read_only()` conserva letterali e nomi di proprietà tra backtick durante la validazione; prima venivano sostituiti da spazi anche nella statement inviata al driver, impedendo query su ``n.`wf:revision` ``. Whitelist, binding, timeout/LIMIT ed errori tipizzati invariati.
- **Verifica**: 5 test in `tests/neo4jReverseSync.test.ts` (envelope, provenance, nessuna scrittura prima di apply, conflitto zero changeset, dedupe/checkpoint) e 7 test in `tests/python/test_neo4j_reconciler.py` (fake driver, frontmatter, conflitto, create, mock, path unsafe, CLI); suite Node 451 test (450 pass + 1 skip pre-esistente), Python 146 pass, test legacy graph-watcher/GraphRAG invariati. Gradi C3 3, C5 3, Neo4j ~2.5/5.

### C6–C8 — Riconciliazione, eventi grafo e collaudo

- **C6 — convergenza senza echo**: `graph_watcher.py` scrive `wf:origin`, `wf:baseHash`, `wf:localHash` (SHA256 del body), `wf:dbHash` e incrementa `wf:revision`; il reconciler riconosce le origini `neo4j`/`reconciler` e salta le revisioni già applicate. Nuovo `server/graphReconciliation.ts` con ledger `.wiki-forge/graph-reconciliation.json` (event id stabili, dedupe, revisioni per nota) e route additiva `POST /api/v1/graph/reconcile`: solo changeset `process:neo4j-reconciler`, conflitti visibili e apply sempre umano. Il ledger non registra eventi in conflitto e la route ignora un `projectId` nel body, usando sempre `X-Project-Id`. 6 test Node e 2 Python nuovi.
- **C7 — propagazione real-time**: nuovo `server/graphEvents.ts` (hub SSE, snapshot, frame `graph:changed`, keepalive 15 s), `GET /api/v1/graph/events` con ruoli Reader/Contributor, publish su `graph.sync.neo4j`, `graph.reconcile` e `changesets.apply`. I frame sono filtrati per progetto, gli stream vengono chiusi a shutdown e il frontend si risottoscrive al cambio progetto. Il frontend consuma lo stream solo via `apiBus.stream()` e aggiorna grafo/vault; adapter puro e zero `fetch` diretti nei componenti. 5 test Node nuovi; OpenAPI passa a 95 endpoint / 90 comandi su bus.
- **C8 — documentazione e gate**: corrette le affermazioni su Cypher live/template mock e sincronizzazione “istantanea” in `docs/GRAPH_RAG.md` e `docs/TECHNICAL_ARCHITECTURE.md`; aggiornati `docs/OPENAPI.md`, `docs/ARCHITECTURE.md`, `docs/ROADMAP.md`, `ROADMAP.md`, piano vivo e proiezione wiki. La deep-research ausiliaria accetta solo output LLM con le intestazioni canoniche e ricade al template deterministico, eliminando un flake pre-esistente.
- **Verifica**: gate completo verde — 462 test Node (462 pass), 148 Python, 6 legacy GraphRAG/watcher, `typecheck`, `build`, registry, docs/wiki sync, `okf_lint.py wiki` e `git diff --check`. Piano: 21/23 step a questo checkpoint; A4/A5 chiusi subito dopo e `auto_apply=true` non viene attivato.

### A4–A5 — Autonomia governata e auto-repair deterministico

- **A4 — modalità `bounded`**: nuova sezione `[autonomy]` nello schema e in 3 config (`mode = "off"` di default, allowlist di script/percorsi/tipi di finding, validator di rivalidazione). Nuovo `src/backend/server/autonomy.ts` con `AutonomyEngine`: in `off` non fa nulla, in `propose` stagea solo proposte, in `bounded` applica solo candidati `read-only`/`report` presenti in allowlist. Ogni apply è preceduto e seguito da rivalidazione (`okf_lint`, `schema_lint`/SHACL, `cq_validator`); un fallimento pre-apply lascia il changeset rejected con il motivo, un fallimento post-apply richiama `rollback()`. L'audit JSONL `.wiki-forge/autonomy-audit.jsonl` registra `process:wiki-forge-autonomy`, esito, finding e changeset. I job scheduler restano `auto_apply=false` e la coda F6 è invariata.
- **A5 — riparazione orfani/frontmatter**: nuovo planner read-only `src/backend/wikiforge/semantics/orphan_repair.py` che emette finding `wikiforge.finding/v1` con ID deterministici, risolve link annidati con `base_parser.slugify()` (`deep/nested/target` → `deep-nested-target.md`) e segnala frontmatter `type`/`status` non validi. Nuovo ponte `src/backend/server/orphanRepair.ts`: genera stub OKF privi di timestamp, normalizza i campi, stagea in modo idempotente per `findingId` e usa `requireOriginal` per rilevare conflitti. Su conflitto il changeset resta pending e non viene scritto alcun file.
- **Verifica**: 20 test Node in `tests/autonomy.test.ts` (3 modi × 6 classi di sicurezza incluso `unknown` fail-closed, rollback pre/post, audit), 2 in `tests/orphanRepair.test.ts` (idempotenza e conflitto a 0 scritture), 4 in `tests/python/test_orphan_repair.py` (determinismo, slugify annidato, idempotenza, CLI read-only). Gate completo verde; piano 23/23, L4 ~4.5/5. Nessun endpoint, envelope o metodo pubblico modificato.

### B0 — Caratterizzazione auth (baseline, nessun cambio funzionale)

- **Nuovo test** `tests/authCharacterization.test.ts` (8 test): fissano il comportamento attuale del gateway — 200 senza `WIKIFORGE_API_TOKEN`, 401 con envelope esatto `{"success":false,"error":"Unauthorized: Invalid or missing X-WikiForge-Token"}` per token mancante/errato, token valido via `X-WikiForge-Token` e `Authorization: Bearer`, `/api/openapi.json` e `/api/docs` pubblici.
- **Gap noti a B0**: il bypass del proxy graph (502 senza token quando FastAPI era irraggiungibile) è stato **corretto in B4**; il reviewer grezzo con default `'human'` resta intenzionalmente il comportamento legacy dopo B5, mentre in strict mode la provenance è vincolata al Principal.
- Nessun file di produzione, endpoint, envelope o metodo pubblico modificato.

### S5/S6 — Documentazione allineata e collaudo finale

- **Indici e guida**: `docs/README.md` indicizza il piano KE (28 file) e `docs/help/modalita-dev.md` spiega badge di sicurezza, **🕒 Schedula**, avvisi F6 e **🗑 Rimuovi** senza duplicare il catalogo generato.
- **Conteggi API**: `docs/OPENAPI.md` riporta 89 endpoint, 84 comandi su 15 moduli (`SchedulerModule` 12 dopo S3); i 5 endpoint rimasti nel gateway sono `docs.openapi`, `docs.swagger` e i tre `graph.proxy`.
- **Collaudo**: verdi `npm test` (339 test: 338 pass, 1 skip pre-esistente), `typecheck`, `build`, pytest (65 pass), `gen_script_registry.py --check`, `check_docs_sync.py`, `docs_to_wiki.py --check`, `docs_wiki_drift.py --check`, `okf_lint.py` e `git diff --check`. Proiezione wiki rigenerata; piano S0–S6 chiuso.

### S4 — Automazione script: UI di scheduling e gestione job

- **Script Control Panel**: badge di sicurezza letto dai metadati `automation` generati (🟢 read-only, 🔵 report, 🟡 workspace, 🟠 wiki-write, 🔴 blocked) e pulsante **🕒 Schedula** accanto a **▶ Run Tool**. Genera l'ID `script-<id>-<timestamp>`, usa l'orario predefinito del catalogo e riusa `collectArgs()` dell'esecuzione manuale; gli script `blocked`/non schedulabili hanno il pulsante disabilitato.
- **Flusso via bus**: la creazione passa da `apiBus.dispatch('scripts.schedule', …)`, mostra nel log gli avvisi F6 (job mutanti creati disabilitati) ed emette l'evento tipizzato `schedule:changed`; nessun `fetch` diretto e nessuna chiamata diretta fra componenti.
- **Agenti & Schedule**: le card dei job script mostrano badge "🕒 job script", `scriptId` e argomenti risolti; solo per `jobKind = script` compare **🗑 Rimuovi** (`apiBus.dispatch('scripts.unschedule', …)`), lasciando intatti i 9 job Use Case. La tab si aggiorna su `jobs_changed` e su `schedule:changed`.
- **View model**: `ScheduleJobView` espone `jobKind`/`scriptId`/`args` e `scriptSafetyBadge()` mappa il catalogo generato senza duplicare la classificazione di sicurezza del backend.
- **Test**: nuovo `tests/toolsModalScheduling.test.ts` (badge, pulsante disabilitato, payload POST con `X-Project-Id`, avvisi F6, evento `schedule:changed`), più estensioni a `keWorkbenchSchedule` e `schedulePanel`. Nessuna nuova route o modifica agli envelope API.

### S3 — Automazione script: API di scheduling e hot-reload

- **Nuove route dichiarative**: `POST /api/scripts/schedule` (`scripts.schedule`) e `DELETE /api/scripts/schedule/:jobId` (`scripts.unschedule`) aggiunte a `ROUTES`/`EndpointTypes` (89 id): OpenAPI 3.1 e tipi TS generati dagli stessi costrutti, senza YAML manuale. Envelope, endpoint esistenti e metodi pubblici di `AgentServer` invariati.
- **Persistenza atomica**: nuovo `scheduler/scriptJobStore.ts` scrive `config/script_schedules.toml` con `atomicWriteFile`, preserva l'header scritto a mano e riutilizza `parseScriptScheduleConfig()` come unica validazione (script noto e schedulabile, cron, argomenti, id duplicati anche rispetto a `agent_schedule.toml`). Il TOML resta la fonte di verità: i job creati sopravvivono al restart.
- **Sicurezza**: gli script `blocked`/non schedulabili sono respinti con 400, gli id duplicati con 409; i job mutanti vengono accettati ma forzati a `enabled = false` con un `warnings` che ricorda l'approvazione F6. La DELETE opera solo sui job `jobKind = script` e non tocca i 9 job Use Case.
- **Hot-reload**: `Scheduler.replaceJobs()` aggiorna l'array dei job in place, la registry `scheduledUseCases` viene ricostruita nello stesso oggetto e `EventTriggerBus.cancelJob()` elimina i debounce pendenti dei job rimossi. L'evento SSE `jobs_changed` viene mostrato nel log live del Workbench, così i job sono attivi immediatamente senza riavvio.
- **Test**: 6 nuovi test end-to-end in `tests/scriptScheduleApi.test.ts` (creazione read-only, mutanti disabilitati, rifiuti, evento bus, cancellazione trigger, restart) più copertura in `openapi.test.ts` e `schedulePanel.test.ts`. Tutte le validazioni Node/Python e i drift check restano verdi.

### S2 — Automazione script: approvazione e audit dei job script

- **Approvazione F6 dei job script**: `decideApproval()` risolve ora la registry combinata (`scheduledUseCases`) oltre a `KE_USE_CASES`: le richieste nate da un use case sintetico `__script__:<id>` possono finalmente essere approvate. Envelope e metodi pubblici di `AgentServer` invariati.
- **Argomenti risolti e redatti**: le approvazioni espongono `jobKind` e `scriptArgs` (default dello step + override del job) con la stessa redazione dell'audit; l'ordine di precedenza è allineato al runner. Gli step `wiki_program_change_apply` continuano a ricevere `reviewer`/`confirm` iniettati dal server.
- **Eventi e audit**: `approval_required` include `scriptIds` e `jobKind`; i run dello scheduler e quelli autorizzati dall'uomo registrano `jobKind` e `scriptId`, mantenendo `actor: human`, `approvalId` e `approvedBy`.
- **UI**: la card F6 distingue "job script" da "use case" e mostra "Args risolti"; il log live nomina gli script invece del solo indice dello step. Tutto via `apiBus`, nessun `fetch` diretto.
- **Regressioni**: nuovi test end-to-end (stage → approve di `okf_log` con scrittura di `wiki/log.md` e audit), mapping view model, render della card e redazione ricorsiva degli argomenti. Nessuna nuova route API.

### S1 — Automazione script: job script e classificazione arg-aware

- **Job script**: `JobDef` ha `jobKind`/`scriptId`; `parseScheduleConfig()` accetta `use_case` oppure `script` (mai entrambi) e carica anche `config/script_schedules.toml`. Gli id duplicati tra i due file vengono respinti; i 9 job Use Case esistenti restano invariati.
- **Use case sintetici**: ogni job script diventa un Use Case a 1 step (`__script__:<scriptId>`) con argomenti risolti dal catalogo; `Scheduler`, F5 e F6 non sono stati riscritti. I job mutanti restano disabilitati e passano dalla coda F6.
- **F5 arg-aware**: `SCRIPT_SCHEMAS` genera `argSafety`; `docs_wiki_drift` con `check=true` è `read-only`, `check_docs_sync` con `fix=true` diventa `workspace`, `blocked` resta sempre tale. Il Policy Agent classifica gli argomenti effettivi con fallback fail-closed.
- **Catalogo e test**: la tabella generata mostra gli override arg; nuovi test in `tests/agentScheduler.test.ts`, `tests/policyAgent.test.ts`, `tests/agentScriptJobs.test.ts` e nei test Python SSOT. Nessun endpoint o metodo pubblico di `AgentServer` è cambiato.

### S0 — Automazione script: SSOT di sicurezza e catalogo generato

- **Classificazione centralizzata**: `SCRIPT_SCHEMAS` (`script_schema.py`) contiene ora `automation` per tutti i 29 script: `safety`, `schedulable`, `enabledDefault`, `defaultSchedule`, `defaultArgs`, `requires`, `notes`. Le classi sono `read-only`, `report`, `workspace`, `wiki-write` e `blocked`.
- **Unica fonte anche in TypeScript e nei documenti**: `gen_script_registry.py` genera `scriptRegistry.generated.ts` e `docs/SCRIPT_AUTOMATION_REFERENCE.md`; `--check` verifica entrambi. Aggiunto il flag `--fix` allo schema di `check_docs_sync.py`, prima non dichiarato.
- **Policy derivata, non duplicata**: nuovo `scheduler/scriptSafety.ts` deriva `MUTATING_SCRIPT_IDS` dal registry generato, conserva il fallback legacy `promote_doc_answer` e tratta gli id sconosciuti come mutanti (fail-closed). `policyAgent.ts` ri-esporta la costante e usa `isMutatingScript` derivato.
- **Contratti OpenAPI**: aggiunto lo schema `ScriptAutomation` a `contracts.ts`/`types.ts` e la proprietà opzionale su `ScriptDefDto`. Nessun endpoint, envelope o metodo pubblico di `AgentServer` è cambiato.
- **Drift semantico**: `check_docs_sync.py` controlla anche il blocco `script-automation`; `docs/help/modalita-dev.md` punta al catalogo generato con hash aggiornato.
- **Documentazione e test**: aggiornati `docs/README.md`, `docs/SELF_WIKI_PLAN.md`, `ROADMAP.md`, `docs/KE_AGENT_SCHEDULER_PLAN.md` e il mapping della proiezione wiki. Nuovi test SSOT Python e aggiornamento di `tests/policyAgent.test.ts`.

### Fase 1 KISS/DRY: catalogo slash commands e pulizia documentale

- **Catalogo unico**: nuovo `docs/SLASH_COMMANDS_REFERENCE.md` con tutti i comandi slash, alias, categoria ed equivalente grafico. `README.md`, `TUTORIAL.md`, `docs/help/chat-comandi.md` e `docs/AGENT.md` ora puntano a questo file invece di duplicare la tabella.
- **Niente funzionalità fantasma**: rimossi i riferimenti a `/rollback` e `/history` come comandi chat esistenti; lo storico e il ripristino restano UI-only e i comandi pianificati sono tracciati in `docs/ROADMAP.md`.
- **Drift semantico**: `scripts/check_docs_sync.py` verifica ora l'hash del blocco `DOC_BLOCK:slash-commands` nei riferimenti delle guide in-app e offre `--fix` per aggiornarlo dopo una modifica al catalogo. Il controllo sostituisce la vecchia verifica dei comandi in `README.md`/`TUTORIAL.md`, ora semplici puntatori.
- **Proiezione wiki**: aggiunto il nuovo documento al mapping e rigenerata la wiki di self-documentazione da `docs/`.

### Fase 2 e 3 del refactoring API: bus backend, client tipizzato e bus UI

- **Bus backend disaccoppiato**: `MessageBus` (`src/backend/server/bus/messageBus.ts`) instrada 82 dei 87 comandi dichiarati in `ROUTES` con contesto `rootDir`/`projectId`/`operationId`/`correlationId`, hook `onClose` per gli SSE, middleware ed eventi `command:handled`/`command:failed`. `AgentServer.getBus()` è accessor additivo; `handleRequest()` e gli altri metodi pubblici restano invariati. I soli route non su bus sono i due endpoint docs pubblici e i tre proxy FastAPI `/api/v1/graph/sync|validate|rag`, lasciati prima di CORS/token.
- **Quindici moduli di dominio**: ai primi cinque (`CatalogueModule`, `ToolsModule`, `ReviewModule`, `IngestionModule`, `GraphModule`) si aggiungono `ProjectsModule`, `ChangesetsModule`, `FilesModule`, `SchedulerModule`, `ExecutionModule`, `VaultModule`, `ReviewStudioModule`, `ResearchModule`, `StudyModule` e `ChatModule`. Tutti ricevono dipendenze iniettate da `DomainServices` e nessuno importa `AgentServer` a runtime.
- **Risultati HTTP-neutrali**: `api/http.ts` definisce `json`, `binary` e `sse`; solo `sendApiResult()` scrive la `ServerResponse`. Le route migrate conservano envelope, percorsi su disco, scrittura atomica e la sequenza SSE `start → stdout/stderr → exit → [DONE]`, inclusi script, use case KE, scheduler e chat.
- **Validazione pronta**: `api/validation.ts` compila gli schemi JSON Schema del catalogo con Ajv; resta non bloccante per evitare cambi di comportamento ai client esistenti.
- **Client tipizzato generato dal catalogo**: `src/shared/api/endpoints.ts` dichiara `EndpointTypes` per tutti gli 87 id con assertion compile-time; `src/frontend/api/client.ts` genera un metodo per endpoint da `ROUTES`, con interpolazione path, query serializzata, header `X-Project-Id`/`X-WikiForge-Token`, `ApiClientError`, raw `Response` per stream/binary e parsing SSE incrementale.
- **Bus UI e nessun fetch sparso**: `src/frontend/core/apiBus.ts` espone `dispatch`/`stream` e pubblica eventi di lifecycle e di dominio (`reviews:changed`, `changesets:changed`, `schedule:changed`, `scripts:executed`). `ApiStorage` mantiene i 51 metodi pubblici e i fallback; `projectService`, `ToolsModal`, `ReviewQueueModal`, `ChangesetReviewModal` e `KEWorkbenchModal` non chiamano più `fetch` direttamente. La facciata conserva anche il `?projectId=` esplicito e gli alias legacy di `wiki.rename` (`newTitle`/`newName`), così gli integration test e i launcher esterni non cambiano.
- **Test e documentazione**: nuovi `tests/bus.test.ts`, `tests/modules.test.ts` e `tests/openapi.test.ts`; aggiornati `docs/OPENAPI.md`, `docs/ARCHITECTURE.md`, `docs/TECHNICAL_ARCHITECTURE.md`, `docs/README.md` e `README.md`, con proiezione wiki rigenerata. `npm test`, `npm run typecheck` e i controlli docs/wiki restano verdi.

### Fase 1 del refactoring API: contratti TypeScript e browser OpenAPI

- **Un'unica fonte di verità per le API**: `src/shared/api/contracts.ts` dichiara oltre 70 endpoint con `defineRoute<Req, Res>()` (metodo, path con `:param`, `operationId`, tag, schemi JSON Schema, flag SSE/binary e nome del comando del bus). `types.ts` contiene i DTO condivisi e `router.ts` il matching dei path. Nessun endpoint viene rimosso e i metodi pubblici di `AgentServer` restano invariati.
- **Specifica OpenAPI 3.1 generata dal codice**: `src/backend/server/api/openapi.ts` produce il documento da `ROUTES`, con `components.schemas`, security `X-WikiForge-Token`, header `X-Project-Id`, metadata MCP e merge non distruttivo della spec FastAPI (`FASTAPI_SERVER_URL`, con snapshot locale dei modelli Pydantic come fallback). Le operazioni del gateway non vengono mai sovrascritte.
- **Swagger UI self-hosted**: nuove route `GET /api/openapi.json` e `GET /api/docs`; gli asset vengono serviti dal pacchetto npm `swagger-ui-dist` con allowlist, senza CDN. La pagina è raggiungibile anche tramite il proxy Vite (`http://localhost:5173/api/docs`) e funziona offline/in Docker.
- **Documentazione**: nuovo `docs/OPENAPI.md`, aggiornati `docs/ARCHITECTURE.md`, `docs/TECHNICAL_ARCHITECTURE.md` e l'indice `docs/README.md`. Test dedicati in `tests/openapi.test.ts`; `npm test`, `npm run typecheck` e i controlli docs restano verdi.

### Nuovi nodi wiki: OKF valido e nessun drift da `docs/`

- **Frontmatter minimo generato per le note nuove**: `ensureOkfFrontmatter()` (in `src/frontend/services/okfFrontmatter.ts`) è usato da New Document, creazione file, salvataggio editor, upload, attach e sintesi deep research. Aggiunge `type: Note` e `title` solo quando mancano, lascia intatto il frontmatter già valido e non tocca i file riservati `index.md`/`log.md`. Le note create dall'utente passano così il lint OKF senza bisogno di template perfetti.
- **La proiezione dipende solo da `docs/`**: `build_bundle()` non legge più la wiki (prima indicizzava le note di `sintesi/`), quindi aggiungere una nota in qualsiasi cartella della wiki non cambia più gli indici generati e non produce `changed:`. `write_bundle()` continua a non cancellare i file extra.
- **Reindex sicuro**: la wiki `wikiforge` è marcata `docsManaged: true` in `config/projects.json`; `executeReindexWorkflow()` la salta, evitando che `okf_reindex.py` riscriva gli indici generati in un formato diverso e crei falso drift.
- Test: `tests/okfFrontmatter.test.ts` e `test_bundle_depends_only_on_docs_not_on_wiki_notes` in `tests/python/test_docs_to_wiki.py`.

### Fix CI: note utente preservate non più segnalate come drift

- **CI Test Suite e OKF Validation tornano verdi**: `scripts/check_docs_sync.py` chiamava `docs_to_wiki.check_bundle()` senza il filtro che già usavano `docs_wiki_drift.py` e i test Python, quindi `architettura/note_architettura.md` (nota scritta dall'utente nella wiki, non proiezione di `docs/`) faceva fallire ogni push con `unexpected:`. La policy è ora centralizzata in `docs_to_wiki.actionable_problems()`: vengono ignorati solo gli `unexpected:` di note **senza** provenance `generated.by: process:docs-to-wiki` (o in `sintesi/`); un file generato rimasto orfano continua a essere segnalato. Lo stesso filtro vale per `check_docs_sync.py`, `docs_wiki_drift.py` e `docs_to_wiki.py --check`, quindi anche note utente create in futuro non rompono la CI.
- Aggiunti test di regressione in `tests/python/test_docs_to_wiki.py` (entry point CI, nota utente con nome qualsiasi, file generato orfano ancora drift) e rafforzato `tests/test_standalone_scripts.py` per pretendere `status: success` dal check.

### Rinomina del pulsante Note rapide in Note

- Il pulsante della vista Scratchpad nella barra in alto si chiama ora **📒 Note** (prima **Note rapide**). Cambia solo l'etichetta italiana (`viewScratchpad` in `core/i18n/strings.ts`): la vista, i pulsanti e i comandi `/note` / `/promote-note` restano invariati. L'etichetta inglese rimane **Scratchpad**.

### Pannello Info Nodo chiuso di default

- Il pannello **Info Nodo** (Node Metadata / Backlinks / Outbound) non è più visibile quando apri una nota: parte **chiuso**. Il pulsante **📊 Info nodo** nella barra dell'editor lo apre e, se premuto di nuovo, lo chiude; lo stato del pulsante riflette quello del pannello. Lo stato iniziale è chiuso a ogni avvio (`contextVisible = false` in `index.ts` e `MarkdownEditor.ts`), mentre l'altezza del pannello resta persistita in `wiki-forge:context-height`. Test dedicati in `tests/nodeInfoVisibility.test.ts` e `tests/editorFormatting.test.ts`.

### Template grafici, pulsante File e Split a tre pannelli

- **Gestione template grafica**: nuova voce **📐 Template** nel menu `⋯` (aggiunta al catalogo azioni come `global:template`, quindi pinnabile nella barra). Apre il **Template Manager**: elenco dei template incorporati e personali, scelta del **predefinito**, creazione/modifica/eliminazione di template utente e pulsante **Nuovo documento**.
- **Nuovo documento**: il pulsante **➕ Nuovo file** nella barra laterale apre ora una finestra con **nome del documento**, **percorso modificabile nella wiki** (per creare la nota in una cartella diversa) e **selezione del template** (con anteprima del contenuto renderizzato). Il valore predefinito è il template scelto nel Template Manager. La nota viene creata tramite `storage.createFile(folderPath, fileName, content)`, perciò il frontmatter OKF v0.2 del template finisce subito nel file.
- **Built-in da `templates/`**: cinque template OKF v0.2 ispirati ai file del repository (`article.md`, `thesis_capitolo.md`, `thesis_domanda.md`, `thesis_sintesi.md`, `reveal/template.md`). I template utente vivono in `localStorage` (`wiki-forge:templates`, `wiki-forge:default-template`), senza modifiche al backend. `{{TITLE}}`, `{{DATE}}`, `{{ID}}`, `{{AUTHOR}}`, `{{CHAPTER_NUMBER}}`, `{{SUBTITLE}}` vengono sostituiti; gli altri segnaposto restano da compilare. Vedi `docs/USER_GUIDE.md` e `docs/help/modifica-note.md`.
- **Pulsante File nella barra in alto**: nuovo toggle **🗂️ File**, primo pulsante **dentro lo stesso riquadro segmentato** di Editor/Note/Grafo/Divisione, che mostra/nasconde il file manager laterale come le altre viste. Stato condiviso in `appStore.filesVisible` (persistito, con migrazione dalla vecchia chiave `wiki-forge:sidebar-collapsed`): lo stesso stato comanda il pulsante, la colonna laterale e il pannello File dello Split. Il vecchio gestore `◀`/`▶` sul bordo della colonna ora usa la medesima fonte di verità.
- **Split a tre pannelli**: **Divisione** ora mostra **File · Editor · Grafo** (non più due). Entrare in Split rende visibile il pannello File; uscire ripristina l'ultima vista singola. Aggiunti `SPLIT_PANE_IDS` e `isThreePaneSplit()` in `core/utils/viewMode.ts`.
- **Nota sui comandi chat**: `/template show` e `/new-article <nome>` sono ancora elencati nel catalogo comandi e negli skill, ma `processChatCommand` non ha handler per essi: il flusso grafico descritto sopra è la via affidabile per creare note da template. Test dedicati in `tests/templateService.test.ts` e `tests/templateModals.test.ts`; aggiornati `tests/viewMode.test.ts` e `tests/headerToolbarCustomizer.test.ts`. Validazione: `npx tsc --noEmit`, `npm test` (301 test, 300 pass, 1 skip), `npm run build` verdi.

### Research Studio — salvataggio delle risposte `/consult`

- Aggiunti due pulsanti accanto a **Copia risposta** nella scheda Consult: **📄 Salva nella wiki (OKF)** e **🗒️ Salva nello Scratchpad**. Il primo crea una nota `Reference` OKF v0.2 in `wiki/general/` validando frontmatter, attori, timestamp e fonti **prima** della scrittura, poi aggiorna gli indici; il secondo scrive una normale quick note in `notes/quick-notes.md`, già gestita dal flusso `/promote-note` e dal pannello Scratchpad della sidebar.
- Nuovo endpoint `POST /api/notes/research/promote-answer`, builder/validator deterministico in `researchAnswerNote.ts`, metodi `ApiStorage.researchPromoteAnswer` e callback `onScratchpadChanged` per aggiornare la sidebar dopo il salvataggio. Test dedicati in `tests/researchAnswerPromote.test.ts`; guida utente aggiornata in `docs/help/research-studio.md`.

### Rigenerazione wiki da `docs/` (script di drift)

- `scripts/docs_wiki_drift.py` ora **rigenera effettivamente la proiezione OKF** nella wiki di wikiforge quando rileva un drift, invece di limitarsi a segnalarlo. `--check` mantiene il vecchio comportamento consultivo in sola lettura. Vengono scritti solo i file generati: le note curate di `sintesi/`, `architettura/note_architettura.md` e `.wiki-forge/` sono preservate.
- **Fix dei percorsi relativi**: `--docs-dir` e `--wiki-dir` (e le stesse opzioni di `docs_to_wiki.py`) sono ora risolti rispetto alla radice del repository, non alla cartella del progetto da cui lo scheduler lancia lo script (`/app/projects/tesi`). Questo elimina i 53 falsi `missing:` dovuti a `cwd` diverso.
- Lo script è registrato come **mutante** in `MUTATING_SCRIPT_IDS`: i run schedulati vengono sottratti dal Policy Agent F5 e accodati per l'approvazione F6; l'esecuzione diretta scrive subito. Aggiornati registry, descrizioni degli Use Case e documentazione.

### Header personalizzabile

- Il menu `⋯` della barra in alto ora contiene **solo** l'elenco **Personalizza barra**, una riga per ogni azione globale: cliccare la riga esegue l'azione, spuntare la checkbox la mostra anche come pulsante nella barra (disattivandola il pulsante scompare). Nessuna seconda lista duplicata. La scelta è persistita in `localStorage` tramite `appStore.pinnedActionIds`; i valori iniziali riproducono il layout storico. La riga di **Wiki Docs** è disponibile solo in Developer Mode. Aggiunti test dedicati (`tests/headerToolbarCustomizer.test.ts`).
- **Editor / Note / Grafo / Divisione restano sempre nella prima riga** della barra. Le altre voci pinnate stanno alla loro destra e, quando non c'è spazio, passano in una **seconda riga centrata rispetto alla finestra** (ridimensionamento gestito senza scorrimento orizzontale). Il pulsante `⋯` resta sempre visibile in fondo alla prima riga; i tre punti sono disegnati in CSS (nessuna dipendenza dal glifo del font).

### Frontend UI/UX & Project Lifecycle — implementazione (Fase 78, fasi 1–7)

- **Design system minimale**: nuovi `styles/tokens.css` (colori, spaziature, raggi) e `styles/primitives.css` (`.wf-btn`, `.wf-field`, `.wf-modal*`, `.wf-menu*`, `.wf-toast*`, `.wf-tab*`, `.wf-palette*`). Le feature CSS riutilizzano le primitive invece di duplicare stili inline.
- **Catalogo azioni unico** (`core/actions.ts`): Header, header nota, menu contestuale e Command Palette leggono la stessa fonte; Research e Studio sono ora **solo globali** (rimossi i pulsanti duplicati dall'header della nota). Handler collegati una volta in `WikiForgeApp.bindGlobalActions()`.
- **Disaccoppiamento**: `core/events.ts` (eventBus tipizzato), `appStore` come unica fonte di verità del progetto attivo (`ApiStorage` delega ad esso), callback tipate per `MarkdownEditor` con overload storico conservato, `core/ui/resizer.ts` condiviso da MainLayout, Sidebar, ChatDrawer e KE Workbench (quattro implementazioni duplicate eliminate).
- **Scorciatoie e i18n**: un solo listener globale (`core/shortcuts.ts`) risolve la collisione `Ctrl+Alt+D` (Digest = `Ctrl+Alt+D`, Wiki Docs = `Ctrl+Alt+W`); `Ctrl+K` palette, `F1` guida, `Ctrl+Shift+D` toggle modalità. Dizionario IT/EN con selettore lingua nell'header e `document.documentElement.lang` sincronizzato (`index.html` ora `lang="it"`).
- **Dialoghi accessibili**: `services/notificationService.ts` (toast + `confirm`/`prompt` asincroni) sostituisce **ogni** `alert`/`confirm`/`prompt` nativo nel frontend.
- **Ciclo di vita progetti**: backend `projectService.ts` con rename, clone, archive/restore, export/import, stats e `DELETE` con **cestino come predefinito** (`permanent` richiede token di conferma, `default` protetto). Nuovo `ProjectManagerModal` frontend; `ConfigManager` non gestisce più creazione/cancellazione progetti e non usa più dialoghi nativi.
- **Documentazione**: aggiornati `ARCHITECTURE.md`, `TECHNICAL_ARCHITECTURE.md`, `USER_GUIDE.md`, `docs/help/progetti-config.md`, `ROADMAP.md`; wiki `wikiforge` rigenerata da `docs/`.
- **Validazione**: `npx tsc --noEmit`, `npm test` (274 pass, 1 skipped), `npm run build` verdi. I test Python passano tranne la nota utente preservata `architettura/note_architettura.md` e i test che richiedono `pyshacl`/`watchdog` non installati in questo ambiente.

### Frontend UI/UX & Project Lifecycle — studio e piano (Fase 78)

- Aggiunto `docs/FRONTEND_UIUX_PLAN.md`: audit dettagliato del frontend (pulsanti Research/Studio duplicati in header globale e header nota, ~746 stili inline, 4 resizer duplicati, 3 listener `keydown` con collisione `Ctrl+Alt+D`, doppia source of truth del progetto attivo) e piano in 7 fasi KISS/DRY con catalogo azioni unico, design system a token, primitive UI, disaccoppiamento, accessibilità/i18n e ciclo di vita progetti completo lato backend/frontend.
- `ROADMAP.md`: nuova fase 78 in stato Todo.

### Note Editor — migrazione a Milkdown/Crepe (WYSIWYG, disaccoppiato)

- **Adapter seam**: `MarkdownEditor.ts` resta lo shell (header, Node Info, Review/Research/Studio/Cronologia, save lifecycle) e delega la superficie di editing a `NoteEditorAdapter` (`EditorAdapter.ts`). Due motori: `CodeMirrorAdapter` (fallback/source view) e `milkdown/MilkdownAdapter` (Crepe 7.23 WYSIWYG, TypeScript vanilla, nessun React). `resolveEngine()` sceglie automaticamente Milkdown nei browser reali e CodeMirror con DOM mock nei test. Le azioni della toolbar sono semantiche (`toggleInline`, `applyBlock`, `insertColor`, `insertAlignment`, undo/redo); gli helper puri condivisi stanno in `editorMarkdownOps.ts`.
- **Caricamento lazily**: `MilkdownAdapter` è importato con `import()` dinamico: Crepe è ESM-only e il subpath `@milkdown/kit/component/diff` non è risolvibile dal test runner Node, che resta quindi sul fallback CodeMirror. Vite emette un chunk `MilkdownAdapter-*.js` separato. CSS Crepe (`common/style.css`, `frame-dark.css`) importati in `index.ts`.
- **Feature Crepe**: toolbar, tabelle GFM, KaTeX, upload immagini, slash command e blocchi di codice CodeMirror attivi; `AI` e `TopBar` disabilitati (Review/Research/Studio esistono già). Upload via `ApiStorage.uploadFile()` in `raw/assets`.
- **Frontmatter OKF byte-identico**: `WikiNote.frontmatterRaw` conserva il blocco YAML esatto; l'editor vede solo il body e `saveCurrentContent()` passa `frontmatterRaw + body` come `fullContent`. `ApiStorage.saveNote()` invia `rawContent`, che il backend scrive verbatim con `safeFs.atomicWriteFile()`.
- **Wikilink nativi**: plugin remark + nodo inline atomico (`milkdown/wikilink.ts`, helper puri in `wikilinkParsing.ts`) mantengono `[[target]]`, `[[target|label]]`, `[[predicate::target|label]]` e `#anchor` invariati durante la serializzazione (remark altrimenti escapa `[[`). Click bridgiati a `onOpenLink`. Colori/allineamenti inseriti come nodi `html` per evitare l'escape del markup.
- **Test e documentazione**: nuovi `tests/editorWikilink.test.ts` (8 test); `tests/editorFormatting.test.ts` e il test di round-trip frontmatter restano verdi. Nuovo `docs/EDITOR_MIGRATION.md`; aggiornati `ARCHITECTURE.md`, `TECHNICAL_ARCHITECTURE.md` e la proiezione wiki da `docs/`.
- **Fix scroll**: il tema Crepe non dichiara un contenitore di scroll e il wrapper dell'editor tagliava il contenuto. `styles/editor.css` rende il nodo `.ProseMirror` lo scroll container (`overflow: auto`): scorrimento verticale per note lunghe e orizzontale per tabelle/codice larghe, toolbar flottante ancorata a `.milkdown`, padding ridotto a `16px 20px` per il pannello ridimensionabile.

### Architettura coerente — Fase 77 (KISS/DRY, addio duplicazioni)

**Scopo originale — selezione del progetto.** Script Control Panel e KE Workbench inviano ora
`X-Project-Id` + `projectId` nel body; il backend sovrascrive gli argomenti `project` obsoleti
inviati dai form e passa `WIKIFORGE_PROJECT_ID` / `WIKI_FORGE_WIKI_DIR` ai processi Python.
Prima, senza header, il backend ricadeva su `default` e un path `wiki` veniva risolto a
`projects/tesi/wiki` anche con `wikiforge` selezionato. `okf_common.py` risolve ora il primo
candidato esistente nella direzione `<cwd> → projects/<selezionato> → <repo root>`.

- **Governance scheduler (A1/F5)**: `executeScheduledJob()` usa `ctx.steps ?? ctx.job.steps`.
  Prime della fix, uno step mutante trattenuto dal Policy Agent veniva rieseguito dal job
  schedulato. Test di regressione in `tests/agentScheduleF5F6.test.ts` (5/5).
- **Validazione config (A8)**: nuovo `src/backend/wikiforge/core/config_schema.py` con schema
  dichiarativo unico; `get_project_config()` fallisce con `ConfigError` su tipi errati; CLI
  `python -m src.backend.wikiforge.core.config_schema [file...]` stampa JSON. 12 test in
  `tests/python/test_config_schema.py`.
- **Registry script come Single Source of Truth (A1/A6)**: `SCRIPT_SCHEMAS` (Python) copre
  29 script (aggiunti `docs_wiki_drift`, `wiki_program_change_propose`,
  `wiki_program_change_apply`). `scripts/gen_script_registry.py` genera
  `src/backend/server/generated/scriptRegistry.generated.ts`; `--check` verifica la sincronía.
  Rimosso il registry duplicato in `agentServer.ts` e il probe a 29 subprocess `--json-schema`
  (endpoint `/api/scripts/list`: ~9,3 s → ~74 ms). 6 test in
  `tests/python/test_script_registry_ssot.py`.
- **Reindex senza fallback duplicato (A1)**: `executeReindexWorkflow()` invoca solo
  `scripts/okf_reindex.py` e propaga errori di avvio/uscita. Nuovo
  `src/backend/server/toolPaths.ts::resolveToolScript()` separa la root degli strumenti dalla
  root dati del progetto ed è usato da tutti i siti di spawn. 42 test workflows/agentServer.
- **Filesystem sicuro (A5/A11)**: nuovo `src/backend/server/safeFs.ts` con `atomicWriteFile`,
  `softDelete`, `listTrash`, `restoreFromTrash`. 23 scritture convertite; `deleteHandler` ora
  sposta nel cestino invece di `unlink`; nuove route `/api/wiki/trash` e
  `/api/wiki/trash/restore`; rimosse le route duplicate `/api/wiki/delete` e `/api/wiki/upload`.
  3 test in `tests/safeFs.test.ts`.
- **Changeset vivi (A7)**: `src/backend/server/changesetStore.ts` implementa
  Plan→Review→Apply sopra `safeFs`, con `/api/v1/changesets`, `/:id`, `/:id/apply`, `/:id/reject`.
  Il pulsante **📋 Proponi changeset** in `ChatDrawer.ts` accoda le proposte LLM senza scrivere
  i file; la coda **📋 Changesets** in `Header.ts` apre `ChangesetReviewModal`, ora project-scoped.
  Il vecchio `src/backend/wikiforge/vault.py` (orfano, nessun chiamante) è stato eliminato: la
  sua funzionalità è ora nel layer Node live. 5 test in `tests/changesets.test.ts`.
  *Correzione storica alla v4.1.0*: la voce "Safe Vault & Changeset Manager (`vault.py`)"
  descriveva un modulo che non è mai stato collegato al server; l'implementazione effettiva è
  quella sopra.
- **Confine runtime esplicito (A2/A3)**: `vite.config.ts` non istanzia più `AgentServer`; Vite
  è solo server statico + reverse proxy, con un unico `apiProxy` condiviso da dev e preview
  che pipes la risposta (SSE incluso). `npm run api` avvia il gateway standalone,
  `npm run dev:all` avvia gateway + UI; `docker-compose.yml` aggiunge il servizio FastAPI
  `kg-api` (:8000, interno) e imposta `FASTAPI_SERVER_URL=http://kg-api:8000` sul gateway.
  Nuovi target Makefile `api`, `kg-api`, `dev-all`. 5 test in `tests/runtimeBoundary.test.ts`.
- **Validazione**: `npx tsc --noEmit` OK; `npm test` 254 pass / 1 skipped;
  `PYTHONPATH=.:scripts pytest tests/python/` 44 pass (1 test fallisce solo perché il bundle
  contiene `projects/wikiforge/wiki/architettura/note_architettura.md`, file locale non
  tracciato dell'utente, da preservare).

### Self-Documentation Wiki — Fase 70-75

- **Plan & mapping (`docs/SELF_WIKI_PLAN.md`)**: `docs/` becomes the self-documentation wiki of wiki-forge. Source stays canonical; a deterministic OKF v0.2 projection is committed in `projects/wikiforge/wiki/` (source + projection, no in-place conversion, so `docs/help/*.md` frontmatter keeps working with `/api/help` and `check_docs_sync.py`). `docs/METRICS.md` is excluded because `npm test` regenerates it. Source language is preserved via `lang/it` / `lang/en` tags.
- **Generator (`scripts/docs_to_wiki.py`)**: idempotent projection of 43 sources into 51 OKF files (6 areas + curated `sintesi/`), with fixed `BUILD_STAMP`, `--check`, `--json` and `--dry-run`. Provenance uses `generated.by: process:docs-to-wiki`, quoted ISO timestamps and a `sources[].resource` pointer to each source document. Relative links are rewritten to generated notes; images resolve to `/docs/mockups/...`.
- **Dedicated project (`projects/wikiforge/`)**: registered in `config/projects.json` with its own `config.toml` (OKF v0.2, area→type map, allowed tags). The generated bundle is committed; `scripts/check_docs_sync.py` now fails on drift and `scripts/okf_lint.py projects/wikiforge/wiki --json` validates it.
- **Consultation UX (Fase 74)**: new **📚 Wiki Docs** top-bar button and `Ctrl+Alt+D` open the Research Studio scoped to `wikiforge` without switching the active vault. `ResearchOpenOptions` gained `projectId`/`scopeLabel`; `ApiStorage` adds explicit project scope to all `research*` calls and `getAllNotes` (both `projectId=` query parameter and `X-Project-Id` header, because the backend gives the header precedence). A scope badge marks the queried project; clicking a source note activates `wikiforge` and opens it in the editor. New in-app help topic `wiki-di-wiki-forge`.
- **Curated accumulation (Fase 75)**: `scripts/promote_doc_answer.py` promotes an approved answer into `wiki/sintesi/` with `verified: human:<id>` and regenerates the indexes; it is human-only and registered as a mutating script blocked by the F5 Policy Agent. `scripts/docs_wiki_drift.py` detects docs/wiki drift and regenerates the OKF projection (curated notes preserved), with `--check` for a read-only advisory report (rationale + sources, always exit 0); it is wired as `weekly-docs-wiki-drift` Use Case 7 with `auto_apply = false` and is hard-blocked by the F5 Policy Agent as a mutating script, so scheduled runs require F6 approval. No job writes to `docs/` or the code.
- **Tests**: `tests/python/test_docs_to_wiki.py` (9 tests: determinism, OKF lint, drift detection, provenance, human verification) and `tests/docsWikiScope.test.ts` (3 tests: scoped URLs/headers and Docs Wiki button wiring); updated scheduler/Use Case/Policy expectations for the new job.

### Self-Documentation Wiki — Fase 76

- **Wiki → program change bridge**: `scripts/wiki_program_change_propose.py` is a read-only step that validates a proposal (JSON or an assistant answer with `wiki-edit` blocks), checks a strict path allowlist and unique `find` matches, requires rationale and sources, and stages the record in `output/program-changes/` without touching program files.
- **Human-only apply**: `scripts/wiki_program_change_apply.py` is a mutating script that refuses to run without `--reviewer human:<id>` and `--confirm`; it snapshots every target file before an exact find/replace and appends a JSONL audit entry. It is hard-blocked from automatic execution by `MUTATING_SCRIPT_IDS`.
- **Use Case 8 / F6**: `ke_wiki_program_change` has a read-only stage step and a mutating apply step. The F5 Policy Agent withholds the apply step into the approval queue; only `POST /api/ke/schedule/approvals/:id/approve` injects the human reviewer and confirmation and executes it with an `actor: human` audit trail. The `wiki-program-change` job has `auto_apply = false` and is disabled by default.
- **Tests**: `tests/python/test_program_change.py` (7 tests: parsing, allowlist, replay protection, snapshots, audit, human reviewer) and `tests/programChangeBridge.test.ts` (3 tests: F5 withholding, F6 apply, direct-execution denial); updated Use Case and Policy expectations (now 8 Use Cases).

### Knowledge Engineer Scheduler — F5 & F6

- **Policy Agent (`scheduler/policyAgent.ts`)**: advisory, fail-closed LLM gate invoked before every job. It selects the read-only steps, forwards mutating ones to the approval queue, and appends a JSONL decision to `output/scheduler/decisions.jsonl` with a mandatory rationale, sources, origin and timestamp. Invalid/unavailable LLM output never widens permissions: it falls back to the deterministic "read-only + approval" rule and still logs a grounded decision. Rationale, sources and errors are redacted before reaching disk. `MUTATING_SCRIPT_IDS` hard-blocks `suggest_tags`, `okf_reindex` and `maturity_calculator` from automatic execution.
- **Event triggers (`scheduler/eventTriggers.ts`)**: debounce bus for `note.created`, `note.modified` and `note.deleted`, fed by `POST /api/ke/schedule/trigger` (webhook) and by the in-app note-creation hooks (`createFileHandler`, `uploadHandler`, `ingestMarkdownHandler`). Events are deduplicated by note path and collapse into a single run after a sliding quiet period (`debounce_seconds`, default 300s). Config keys: `event_trigger` and `debounce_seconds`; the shipped `note-created-review` job is opt-in.
- **Approval queue (`scheduler/approvalStore.ts`)**: pending/approved/rejected/failed requests persisted atomically in `.wiki-forge/scheduler-approvals.json`. Execution of a withheld step happens only after an explicit human POST, preceded by review snapshots of all wiki notes and followed by an audit entry with `actor: human`.
- **Scheduler changes**: preflight hook with a `job_skipped`/`policy_decision`/`approval_required`/`event_queued`/`event_triggered` SSE contract, `TriggerEvent` propagation to audit and LLM context, and `recordApprovalRun()` for human-authorised runs. `PYTHONIOENCODING=utf-8` is now set for spawned Python steps so Unicode output cannot fail a step on Windows.
- **REST API**: `GET /api/ke/schedule/decisions?jobId=&limit=`, `GET /api/ke/schedule/approvals?status=&jobId=`, `POST /api/ke/schedule/trigger`, `POST /api/ke/schedule/approvals/:id/approve` and `/reject` (optional `reviewer` and `reason`). All keep the existing `WIKIFORGE_API_TOKEN` guard; RBAC remains a future extension.
- **Workbench UI**: the **🤖 Agenti & Schedule** tab now shows a **Policy & Approvazioni** section with each decision's rationale and sources, pending mutating steps with explicit **✅ Approva** / **❌ Rifiuta** controls, and live refresh on the new SSE events. New pure view models and log mappings live in `schedulePanel.ts`.
- **Tests**: `tests/policyAgent.test.ts` (7), `tests/eventTriggers.test.ts` (5) and `tests/agentScheduleF5F6.test.ts` (5) plus 2 new `schedulePanel.test.ts` cases. Total: 229 tests, 228 pass, 1 skipped.

### Knowledge Engineer Scheduler — F0, F1, F2, F3 & F4
- **Shared Use Case runner (`useCaseRunner.ts`)**: the SSE execution logic was extracted into a reusable `runUseCase()` with an injected event callback and dependencies. The `/api/ke/use-cases/execute` endpoint now delegates to it with an identical event stream, so the future scheduler will not duplicate the execution path. F2 adds an optional `AbortSignal` that terminates the child process and waits for its `close` event; without a signal the SSE behaviour is unchanged.
- **Schedule configuration (`config/agent_schedule.toml`)**: six confirmed jobs with `auto_apply = false`; only reports are automated (`okf_reindex` and the frontmatter-writing `maturity_calculator` are excluded via `steps`).
- **Cron & config validation (`scheduler/cron.ts`, `scheduler/jobStore.ts`)**: 5-field cron and `every=<n>m|h|d` parsing via the lightweight `cron-parser` library, timezone-aware `nextRunAt()` (UTC instants), Italian schedule descriptions, and per-job validation that skips invalid entries instead of stopping startup.
- **Dependency**: added `cron-parser` (CommonJS, Node ≥18).
- **Scheduler engine (`scheduler/scheduler.ts`)**: deterministic `Scheduler` with a single self-rescheduling tick, injectable clock/timers/state/lock/executor, single-flight protection, `max_concurrency`, retry with 1m/5m backoff, timeout via `AbortController`, graceful `stop()` and a status snapshot consumed by the F3 API. Runs interrupted by a previous process are detected at startup and retried immediately. F3 adds `subscribe()`, runtime overrides and `cancelJob()`.
- **Runtime state & lock (`scheduler/runtimeState.ts`, `scheduler/lock.ts`)**: atomic writes to `.wiki-forge/scheduler-state.json` (missing/corrupt state rebuilt from config), PID-based `.wiki-forge/scheduler.lock` that recovers stale locks and never deletes a lock taken over by another process. Both paths are gitignored.
- **Audit & logs**: one redacted JSONL entry per run in `output/scheduler/audit.jsonl` plus a redacted per-run log file; API keys and tokens are stripped before anything reaches disk.
- **Runtime wiring (F3)**: `AgentServer.startScheduler()`/`stopScheduler()` load the TOML at boot and run the engine inside the API process; `httpServer.ts` starts it and cancels active jobs on `SIGINT`/`SIGTERM`. `AgentServer.executeScheduledJob()` forwards `AbortSignal` and `stepIndices` to `runUseCase()`, so mutating steps stay excluded. A broken config is reported by `GET /api/ke/schedule` without stopping the server.
- **REST & SSE API (F3)**: `GET /api/ke/schedule` (config + snapshot + errors), `PATCH /api/ke/schedule/:id` (enable/disable, cron change — persisted as overrides in `.wiki-forge/scheduler-state.json`, TOML stays the source of truth), `POST /:id/run` (SSE with scheduler events plus the original `use_case_event` stream), `POST /:id/cancel`, `GET /api/ke/schedule/runs?jobId=<id>` (filterable audit trail) and `GET /api/ke/schedule/events` (live SSE). Manual cancellation returns the job to its cron slot; shutdown cancellation is retried immediately on restart. All routes use the existing `WIKIFORGE_API_TOKEN` check.
- **Workbench tab (F4)**: new **🤖 Agenti & Schedule** tab in `KEWorkbenchModal.ts` with one card per job (role, Use Case, readable cron, next run, last outcome, failures), enable/disable and schedule-change buttons, **Esegui ora** streaming scheduler + Use Case events into the existing `LogConsole`, **Annulla**, a live SSE status stream and a compact run history. `schedulePanel.ts` holds the pure view model, UTC formatting, SSE frame parsing and event-to-log mapping.
- **Tests (F4)**: `tests/schedulePanel.test.ts` (8 tests) and `tests/keWorkbenchSchedule.test.ts` (2 DOM/fetch-mock tests). Total at F4: 210 tests, 209 pass, 1 skipped.
- **Tests (F0–F3)**: new `tests/useCaseRunner.test.ts` (4 tests), `tests/agentScheduler.test.ts` (8 tests, DST/timezone and shipped-config contract), `tests/agentSchedulerEngine.test.ts` (11 tests, including three consecutive slots without duplicates, restart recovery and the two cancellation policies) and `tests/agentScheduleApi.test.ts` (8 tests, full REST/SSE contract).

### KE Workbench Console
- **Hide & resize**: the Console Output has a `▾/▴ Console` toggle and a drag handle; height and collapsed state persist in `localStorage` and are re-clamped on window resize.

### Study Studio (UI)
- **Single study console (`StudyStudio.ts`)**: one modal with seven horizontal tabs — **Guida**, **Quiz**, **Mindmap**, **Audio**, **Note**, **Promuovi**, **Tesi** — reusing the Review Studio shell with an amber accent. Opened from the **📚 Studio** top-bar/editor buttons, the note context menu (Guida / Quiz / Mindmap / Copione audio), and `Ctrl+Alt+G/K/M/A`.
- **Study API (`agentServer.ts`)**: new routes `POST /api/notes/study/guide`, `/quiz`, `/mindmap`, `/audio-overview`, `/note`, `/promote-note`, `/thesis-chapter`.
- **Deterministic helpers (`studyHelpers.ts`)**: pure, unit-tested builders for study guides, exact-count quizzes (1–25), heading/wikilink mind maps with graph JSON, Host A / Host B audio scripts and thesis chapters filtered by maturity.
- **Command parity**: `executeStudyGuideWorkflow`, `executeQuizWorkflow`, `executeMindmapWorkflow`, `executeAudioOverviewWorkflow`, `executeNoteWorkflow`, `executePromoteNoteWorkflow` and the new `executeThesisChapterWorkflow` all call the shared builders, so chat and modal produce identical artefacts. `/thesis-chapter` is now routed in TypeScript and refreshes both `output/thesis-<slug>.md` and the canonical `output/thesis_compiled.md`.
- **UX details**: quiz count is exact (clamped 1–25), `sources` use real `note.path` values (no `wiki/wiki/...`), promotion uses the selected scratchpad entry and its text for the article title, and the Mindmap tab falls back to the first note.
- **Tests**: new `tests/studyHelpers.test.ts` (10 tests) and 4 integration tests in `tests/agentServer.test.ts`.
- **Documentation alignment**: README + docs index, GUIDA_OPERATIVA, USER_GUIDE, TUTORIAL (§2 and §4), TECHNICAL_ARCHITECTURE (§2.13), AGENT, WORKFLOW, CHANGELOG, both ROADMAPs, in-app help (new `study-studio` topic plus `inizio`, `barra-alto`, `modifica-note`, `chat-comandi`, `studio-sintesi`, `esportare`).

### Research Studio (UI)
- **Single query console (`ResearchStudio.ts`)**: one modal with six horizontal tabs — **Consult**, **Ricerca**, **Backlink**, **Correlate**, **Traccia**, **Deep Research** — reusing the Review Studio shell with a cyan accent. Opened from the **🔎 Research** top-bar button, the **🔎 Ricerca** editor button, the note context menu (Backlink / Correlate), `Ctrl+Alt+Q/S/B/L/T/H`, or by typing one of the six commands in chat.
- **Research API (`agentServer.ts`)**: new routes `GET /api/notes/research/search`, `GET /api/notes/research/backlinks`, `GET /api/notes/research/related`, `GET /api/notes/research/trace`, `POST /api/notes/research/consult`, `POST /api/notes/research/deep-research`.
- **Deterministic helpers (`researchHelpers.ts`)**: pure, unit-tested functions for tokenisation/key terms, ranked full-text search, wikilink backlinks, related-note suggestions (shared tags + vocabulary, excluding existing links) and trace-source resolution.
- **LLM paths with fallback**: `consultWiki` ranks the notes and answers with the configured model, falling back to a deterministic note list; `generateDeepResearch` writes `output/research-*.md` and `wiki/synthesis/*.md` with a source-attribution matrix and knowledge gaps, using the LLM for the body when available.
- **Tests**: new `tests/researchStudio.test.ts` (6 helper tests) and 4 integration tests in `tests/agentServer.test.ts`.
- **Documentation alignment**: README + docs index, USER_GUIDE, TUTORIAL (§2 and §5), TECHNICAL_ARCHITECTURE (§2.12), AGENT, CHANGELOG, ROADMAP, in-app help (new `research-studio` topic plus `inizio`, `barra-alto`, `modifica-note`, `chat-comandi`).

### Review Studio (UI)
- **Single review console (`ReviewStudio.ts`)**: one modal with four horizontal tabs — **Verifica**, **Critica**, **Digest**, **Confronta versioni** — dark theme and emerald accent. Opened from the note context menu (`ReviewContextMenu.ts`), the **🧐 Revisione** editor button, or `Ctrl+Alt+R/C/D/F`.
- **Review API (`agentServer.ts`)**: new routes `GET /api/notes/review/meta`, `POST /api/notes/review/verify`, `GET /api/notes/review/digest`, `POST /api/notes/review/critique`, `GET /api/notes/review/snapshots`, `GET /api/notes/review/diff`, `POST /api/notes/review/restore`.
- **Deterministic quality gate and digest**: `getReviewMeta` checks internal links, OKF frontmatter, tags, cited sources and `stale_after`; `getReviewDigest` groups `wiki/log.md` activity by day with health stats and next actions. Human verification reuses `recordHumanVerification` (same path as `/verify`).
- **Local snapshot store**: pre-write content saved to `.wiki-forge/snapshots/<note-path>/<timestamp>.md` plus a `.json` sidecar; the latest 25 snapshots per note are retained, gitignored, no git binary required. Unified line-by-line diff and one-click restore.
- **Critique tab**: LLM-backed adversarial review (`fast`/`standard`/`deep`, selectable focus) with a deterministic fallback when no provider is configured.
- **Design deliverables**: rewritten `docs/mockups/review-studio.html` and 5 regenerated PNG previews (Verifica, Critica, Digest, Diff, context menu), documented in `docs/mockups/README.md`.
- **Documentation alignment**: README + docs index, GUIDA_OPERATIVA, USER_GUIDE, TUTORIAL (§2 and §5.1), ARCHITECTURE, TECHNICAL_ARCHITECTURE (§2.11), AGENT, WORKFLOW, OKF_SPEC, THESIS_GUIDE, in-app help (new `review-studio` topic + `inizio`, `stati-okf`, `modifica-note`, `barra-alto`, `chat-comandi`, `maturita-metriche`), and both ROADMAPs.
- **Icon change**: the Review Studio entry points now use 🧐 instead of 🔍 (the editor button, the `review-studio` help topic icon, mockups and docs), because 🔍 was too similar to the Research Studio 🔎. 🔍 is kept where it means search/zoom/consult.

### Documentation & Screenshots Refresh
- **New `docs/GUIDA_OPERATIVA.md`**: single non-technical operational guide (glossary, Focus/Developer modes, activities A–I, typical workflow, best practices); indexed as the recommended starting point in `docs/README.md` and root `README.md`.
- **Recreated UI/UX screenshots (`img/`, 21 JPG @1920×1080)**: captured from the running app against the real `tesi` vault — 13 student scenarios (onboarding wizard, editor, upload, markdown import, wikilinks/backlinks, graph, split, scratchpad, chat commands, compile progress, study help) and 8 Knowledge Engineer scenarios (developer mode, KE Workbench, use-case log, Tools panel, tools execution log, Config Manager general/LLM, `/audit` chat); removed the 18 outdated screenshots.

### Bug Fixes
- **Mojibake repair in `agentServer.ts`**: 63 chat-output strings (e.g. `/audit`, `/quiz`, `/mindmap`, wizard and promote-note responses) were stored with double encoding (`ðŸ›¡ï¸ Audit Report` instead of `🛡️ Audit Report`, `ProtÃ©gÃ©` instead of `Protégé`); restored the correct UTF-8 characters.

### Context-Sensitive In-App Help & UI Polish
- **Help panel (F1 / `?` button)**: new `HelpPanel` component with live search, topic grouping, context-aware suggestions (⭐), and a "💬 Chiedi all'agente" hand-off that prefills the chat drawer.
- **`/help [topic]` chat command**: deterministic index/topic rendering served from `docs/help/*.md` (15 topics, including the new `review-studio`), plus new backend routes `GET /api/help` and `GET /api/help/<id>` (no LLM required, works offline).
- **Help context registry**: Config, Tools, Import, Wizard, KE Workbench, Version Timeline, upload and compile flows register their context so the panel suggests the relevant topic; fallbacks derive from mode/view.
- **Sidebar collapse**: toggle on the left sidebar (file manager + tag cloud), persisted in `localStorage` (`wiki-forge:sidebar-collapsed`).
- **Editor Cronologia**: new **🕐 Cronologia** button in the editor header opens the existing *Version History & Rollback* modal (`VersionTimeline.ts`), previously unreachable.
- **Docs realignment**: drift fixes across TUTORIAL, USER_GUIDE, WORKFLOW, README, KE_PLAYBOOK, MIGRATION, AGENT, ARCHITECTURE, TECHNICAL_ARCHITECTURE and THESIS_GUIDE; new `docs/README.md` documentation index; `scripts/check_docs_sync.py` now validates `docs/help/*.md` frontmatter (id, keys, `id == filename`, docs/README coverage).

## [4.1.0] - 2026-10-22

### Knowledge Engineer Cockpit, Stateful Procedure Engine & Plan-Review-Apply Vault
- **Unified Health & Metrics Engine (`health.py`)**:
  - Aggregates SHACL violations, Competency Question gaps, KE maturity score, raw pending items, orphan ratio, and broken links into a single 0-100 Health Score and L1-L4 Maturity Level.
  - Automatically generates `.wikiforge/STATUS.md` and logs historical snapshots to `.wikiforge/metrics/history.jsonl`.
  - Exposes REST endpoint `/api/v1/health` in FastAPI and AgentServer.
- **Safe Vault & Changeset Manager (`vault.py`)**:
  - Implemented atomic file writes using temporary files and `os.replace`.
  - Soft-delete moving removed files to `.wikiforge/trash/` with timestamping.
  - Staged Changeset JSON proposals (`.wikiforge/changesets/`) ensuring Plan-Review-Apply safety model.
- **Stateful Procedure Engine (`procedures.py`)**:
  - Declarative TOML procedure workflows in `config/procedures/*.toml` (including predefined KE procedures `ke.bootstrap`, `ke.intake`, `ke.compile`, `ke.ontological-integrity`, `ke.validate-cq`, `ke.export-semantic`).
  - DAG requirement validation, automated script execution, human review pauses, exit criteria validation, and run state persistence in `.wikiforge/state/<run_id>.json`.
  - Procedure execution REST endpoints (`GET /api/v1/procedures`, `POST /api/v1/procedures/run`, `POST /api/v1/procedures/runs/:id/approve`).
- **Resumable User Wizards**:
  - Added user wizard TOMLs (`user.onboarding`, `user.add-sources`, `user.weekly-check`) saved to `.wikiforge/wizard_state.json`.
  - Added **🔄 Riprendi Wizard** button in Focus Mode (`SimpleModeDashboard.ts`) for one-click session resumption.
- **Live Sync & ETag Conflict Prevention**:
  - Live Server-Sent Events endpoint `/api/v1/sync/events`.
  - SHA256 ETag `If-Match` validation on `saveWikiNote` returning HTTP 412 (Precondition Failed) on concurrent write collisions.
- **Frontend KE Cockpit & Command Palette (`Ctrl+K`)**:
  - Built `KECockpitModal.ts` displaying top health metrics card, Next Best Action recommendations, and procedure execution stepper.
  - Built `CommandPalette.ts` (`Ctrl+K`) for global note search and procedure actions.
  - Built `ChangesetReviewModal.ts` for unified diff review, accept/apply, and rejection of staged changesets.
- **Documentation Overhaul**:
  - Updated `README.md`, `AGENT.md` (adding Session Startup Directive), and created `docs/ARCHITECTURE.md`, `docs/KE_PLAYBOOK.md`, `docs/USER_GUIDE.md`, `docs/PROCEDURES.md`, and `docs/MIGRATION.md`.

## [4.0.0] - 2026-10-20

### Decoupled 5 Macro-Components Architectural Refactoring (KISS & DRY)
- **Centralized Core Library (`wikiforge-core`)**:
  - Implemented `get_project_config()` in `src/backend/wikiforge/core/config.py` as Single Source of Truth for loading `config.toml` with absolute path resolution and fallback defaults across all services and scripts.
  - Expanded domain-specific exception hierarchy in `src/backend/wikiforge/core/exceptions.py` with `IngestionError` alongside `WikiForgeError`, `ConfigError`, and `ConversionError`.
  - Defined dynamic script schema registry contract in `src/backend/wikiforge/core/script_schema.py`.
- **Dynamic CLI Schema Contract & Argument Mapper**:
  - Implemented `--json-schema` CLI flag across Python scripts in `scripts/`.
  - Replaced hardcoded `switch` statement in `agentServer.ts` with a generic `buildCliArgsFromSchema` argument mapper.
  - Updated `GET /api/scripts/registry` to query script schemas dynamically.
- **Unified SQLite Ingestion Queue Engine (`wikiforge-ingest`)**:
  - Refactored `scripts/conv2md.py` to use `scripts/ingest_queue.py` persistent SQLite database (`.wiki-forge/ingest_queue.db`) for file state lifecycle tracking (`pending`, `processing`, `completed`, `failed`) and SHA256 idempotency checking.
  - Removed duplicate `.wiki-forge/file_hashes.json` file cache logic.
- **API Gateway Consolidation (`wikiforge-api-gateway`)**:
  - Implemented HTTP reverse proxy in `AgentServer` (`agentServer.ts`) for `/api/v1/graph/*` endpoints (`sync`, `validate`, `rag`) to proxy requests to FastAPI Knowledge Graph backend service (`FASTAPI_SERVER_URL`), exposing a single unified API URL base (`http://localhost:3001/api/...`) to the Web UI.
- **Documentation Overhaul**:
  - Updated `docs/TECHNICAL_ARCHITECTURE.md` with Mermaid topology diagram for the 5 macro-components architecture.
  - Updated `README.md` directory layout to reflect `src/backend/wikiforge/core/`.

## [3.5.0] - 2026-10-15

### Refactoring Architetturale (KISS/DRY)
- **Decoupling**: Rimossa la logica LLM CoT da `conv2md.py` per rispettare il principio di singola responsabilità (KISS); creata `scripts/enrich_cot.py`.
- **DRY**: Introdotto `BaseGraphExporter` in `src/backend/wikiforge/semantics/base_parser.py` per unificare il parsing Markdown tra gli exporter RDF e Cypher.
- **DX**: Aggiunta gerarchia di eccezioni personalizzate (`WikiForgeError`, `ConfigError`, `ConversionError`, `GraphValidationError`) in `src/backend/wikiforge/core/exceptions.py`.
- **UI**: Esposto endpoint `GET /api/scripts/registry` ed aggiornato `ToolsModal.ts` nel frontend per generare dinamicamente i form UI dallo schema backend (DRY).

## [3.4.1] - 2026-10-10

### Added
- **Agent chat window enlarging (`src/components/chat/ChatDrawer.ts`)**: a `⛶` header button (or double-click on the title bar, or `Esc` to restore) maximizes the chat drawer into a full-screen overlay; a drag handle on the drawer's left edge lets the user resize the docked width (320px–~viewport), with the chosen width persisted in `localStorage`. Sticky sizing: opening the chat keeps the last maximized/resized state.
- **Scratchpad viewer in the sidebar (`src/components/ui/Sidebar.ts` + `GET /api/wiki/scratchpad`)**: the quick notes saved with `/note` (`notes/quick-notes.md`) are now listed in a dedicated `🗒️ Scratchpad` section below the tag cloud, with expandable per-entry previews (timestamp + text), a reload button, and a `🚀 Promuovi` action that runs `/promote-note <id>` in the chat. The server parses `## [timestamp]` blocks into entries; empty/missing scratchpad renders a friendly hint instead of an error.
- **Scratchpad note deletion & resizable panel**: a `🗑️ Cancella` button (with confirmation) removes a single entry via `POST /api/wiki/scratchpad/delete` (the server rewrites the scratchpad file without the deleted block); a `ns-resize` drag handle on the section's top edge lets the user resize the scratchpad panel height, persisted in `localStorage` (`wiki-forge:scratchpad-height`).
- **Project-scoped scratchpad**: quick notes now live in the active project's folder (`projects/<id>/notes/quick-notes.md`) instead of a global repo-root `notes/`, so they are versioned with the project and the agent only ever reads the active project's files. Updated `/note`, `/promote-note`, the scratchpad API, and the sidebar viewer accordingly.

### Fixed
- **`tmp-ke-test-*` folders accumulating at repo root** (`tests/keUseCases.test.ts`): the KE Use Case suite created a temp dir in `before()` but never removed it in `after()`, leaving junk folders after each test run; the temp dir is now cleaned up.
- **Removed leftover root `wiki/` folder** (test artifacts `prova`/`test-empty-folder`): the agent knowledge commands already resolve the active project's `projects/<id>/wiki`; the stray root folder no longer exists to confuse prompt context.
- **Expanded Agent Command Menu (`src/components/chat/commandCatalog.ts`)**: a clickable "Comandi" bar in the agent top bar expands an inline panel with every agent slash-command grouped by topic (Ingestione, Curatela, Audit, Ricerca, Studio, Knowledge Engineering, Presentazioni, Utility). Clicking a command pre-fills the chat input. Replaces the fixed shortcut buttons.
- **Human Review Command (`/verify`)** in `src/server/agentServer.ts`: records an OKF v0.2 `verified: - by: human:<id>` entry on a note, optionally promoting it to `status: stable`, and appends a dated entry to `wiki/log.md`. This is the only action that flips a node to the `human-reviewed` trust tier (🟢) in the graph and sidebar. Alias: `/human-review`. Documented in `skills/wiki-curate/SKILL.md` and `docs/AGENT.md`.

### Fixed
- **`make okf-lint` on fresh CI checkouts** (`Makefile`): the targets linted `wiki/`, which is gitignored and absent on a fresh checkout (CI failed with `Path 'wiki/' does not exist`). `okf-lint`/`okf-validate` now auto-detect the wiki: root `wiki/` if present, otherwise every populated `projects/*/wiki`, failing only when no wiki is found.
- **OKF lint violations in the `tesi` project wiki**: added missing OKF v0.2 frontmatter to `projects/tesi/wiki/tools/comandi-uso-wiki.md` and `projects/tesi/wiki/Q&A/sintesi-previsioni-lavoro-hr-md.md`, so `make okf-lint` passes on project wikis.
- **KE Workbench "script not found" + `spawn python3 ENOENT`** in `src/server/agentServer.ts`:
  - Registered the previously missing `schema_infer` and `schema_lint` tools in `SCRIPT_REGISTRY` (with dedicated `buildCliArgs` cases), so KE Use Case 1 (`ke_schema_modeling`) and the Script panel can run them.
  - Resolved Python scripts against the repository root instead of the per-project root (`projects/<id>`), fixing ENOENT/`can't open file` for any non-default project.
  - Added `resolvePythonCommand()`/`PYTHON_CMD` fallback (`python3` → `python`) for host environments where the `python3` alias is unavailable.
  - Auto-injected `--project <id>` when running schema tools for a non-default project, so project-local `config.toml`/wiki paths are used.
  - `Dockerfile.ui`: installed `python3`, `pip`, and `requirements.txt` so the API/UI containers can actually spawn the python script runners (rebuild required: `docker compose up -d --build`).
- **Nested `verified` parsing** in `src/services/markdownParser.ts`: added `MarkdownParser.extractVerifiedActors()` so OKF v0.2 `verified: - by:` object lists are read correctly; previously nested human/process actors were invisible, causing notes to be mis-tiered (e.g. a human-verified note shown as `machine-confirmed`).

## [3.4.0] - 2026-10-06

### Added
- **Native Desktop Shell & Local API Token Security (Modulo A / Phase 52)**:
  - Added Tauri v2 desktop scaffolding in `src-tauri/` (`tauri.conf.json`, `Cargo.toml`).
  - Added local token authentication middleware (`X-WikiForge-Token` or Bearer header) in `src/server/agentServer.ts` securing local HTTP endpoints.
- **Two-Step CoT Ingestion Pipeline & Persistent Queue with Vision Support (Modulo B / Phase 53)**:
  - Upgraded `scripts/conv2md.py` with Two-Step Chain-of-Thought processing (Analysis -> Generation) and SHA256 fast-path hash caching (<10ms skip).
  - Built persistent SQLite/disk ingestion queue engine (`scripts/ingest_queue.py`) with retry logic and REST/SSE progress endpoints in `AgentServer`.
  - Added multimodal Vision captioning fallback for PDF embedded figures.
- **Dedicated Web Clipper Chrome Extension (Modulo C / Phase 54)**:
  - Developed Chrome Manifest V3 extension in `extension/` (`manifest.json`, `popup.html`, `popup.js`, `content.js`, `background.js`) using `@mozilla/readability` and `turndown` for HTML-to-Markdown conversion.
  - Connected extension popup to local API (`/api/wiki/upload` / `/api/clip`) via secure token authentication.
- **Deep Research Web Engine & Auto-Synthesis (Modulo D / Phase 55)**:
  - Extended `/deep-research` in `src/server/agentServer.ts` with web search provider query generation and execution (Tavily/SearXNG/mock).
  - Added user search query preview & confirmation flow, auto-synthesizing research notes into `wiki/synthesis/` with `<think>` reasoning trace streaming.
- **Topological Graph Insights & Louvain Community Detection (Modulo E / Phase 56)**:
  - Added Louvain community detection and graph insight extraction (surprising connections, knowledge gaps) in `scripts/graph_analytics.py` and REST API endpoints in `AgentServer`.
  - Updated `src/components/graph/ForceGraphViewer.ts` with community palette coloring, cluster toggles, and "Deep Research" trigger button on gap cards.
- **Asynchronous Human-in-the-Loop Review Queue (Modulo F / Phase 57)**:
  - Created persistent review queue storage (`.llm-wiki/reviews.json`) and LLM item flagging (`Create Page`, `Deep Research`, `Skip`).
  - Built interactive UI panel `src/components/tools/ReviewQueueModal.ts` for human approval, editing, and rejection of recommendations.
- **Agent Skills Execution Security & Skill Scanner (Modulo G / Phase 58)**:
  - Added dynamic `SkillScanner` in `src/server/agentServer.ts` scanning `skills/*/SKILL.md` and added `/skill` command to chat drawer.
  - Implemented explicit user safety approval modal prompt for shell command executions and workspace boundaries.
- **UI/UX Reasoning & Render Enhancements**:
  - Added `<think>` reasoning trace collapsible blocks in `src/components/chat/ChatDrawer.ts` and `src/core/utils/markdown.ts`.
  - Enhanced KaTeX math formula and Mermaid diagram rendering error fallbacks in `src/components/editor/MarkdownEditor.ts`.

### Fixed
- **Web UI Favicon**: Added `public/favicon.svg` and linked it from `index.html`, removing a 404 on `/favicon.ico`.
- **View Mode Persistence**: The Editor/Graph/Split selection is now stored in `appStore` (`wiki-forge:view-mode`) and restored across reloads.

### Changed
- **Simple Mode Relocated to the Header**: The 3-step flow (`📥 Carica` → `⚡ Compila` → `💬 Chiedi`) moved from a full-width panel above the editor into a compact pill group centred in the top bar, rendered via a new `#simple-mode-slot` in `MainLayout`. The previously hardcoded 60–140% scale slider was removed in favour of fixed compact sizing.
- **Node Metadata Panel Moved Below the Editor**: `ContextPanel` changed from a 280px right-hand sidebar to a full-width horizontal bar under the editor/graph row, with title, tags, OKF trust badges, backlinks and outbound links laid out as inline clickable chips. Its resizer changed from horizontal (`col-resize`, 200–500px) to vertical (`row-resize`, 84–420px).
- **Sidebar Toolbar Single Row**: The five file-operation buttons were hardcoded into two separate containers (`#toolbar-primary` / `#toolbar-secondary`), forcing two rows regardless of available width. They now share one `.sidebar-toolbar` flex container with `flex-wrap`, so they fit on one line and wrap only when the sidebar is narrowed. The previously dead `.sidebar-toolbar` rules in `sidebar.css` were activated and extended with hover/focus states.

### Fixed
- **Unmatched API Routes Hung Instead of Returning 404**: `AgentServer.handleRequest()` returns `false` when no route matches, but `httpServer.ts` discarded the resolved value, so unknown paths never received a response and the client hung indefinitely. This masked missing routes as infinitely-pending requests. The server now answers `404` (JSON) for unmatched paths and `500` for handler exceptions, provided headers have not already been sent.
- **KE Workbench "Guided Use Cases" Showed Nothing**: The panel rendered empty because `GET /api/ke/use-cases` never responded. The `api` container runs `npx tsx` without hot reload, so a running instance predating a server-side commit does not expose newer routes, and the unmatched-path hang above made the request stall silently. `KEWorkbenchModal` now surfaces fetch failures (message and endpoint) in `#ke-usecase-list` instead of only logging to the console.
- **Script Control Panel Showed an Empty Menu**: `ToolsModal` fetched `/api/scripts/list` and `/api/scripts/execute` with relative URLs. In the Docker setup the UI (Vite, `:5173`) and the API (`:3001`) are separate origins, so those requests hit the Vite dev server instead of the API. They now go through the shared `resolveApiBaseUrl()` helper exported from `ApiStorage`, matching every other component.
- **Vite `/api` Proxy Always Returned 502**: Two compounding faults. `VITE_API_BASE_URL=http://127.0.0.1:3001` was reused as the proxy target, but inside the `ui` container `127.0.0.1` is the container itself rather than the `api` service, so the upstream connection failed. Additionally `getOriginalUrl()` read `req.url`, from which Connect has already stripped the `/api` mount prefix, producing `http://…:3001/scripts/list`. Introduced a separate `VITE_PROXY_TARGET` (set to `http://api:3001` in `docker-compose.yml`) and restored the `/api` prefix before forwarding.
- **Silent Script Registry Failure**: `fetchScriptRegistry()` swallowed every error with an empty `catch`, rendering an empty left menu with no indication of what went wrong. Failures now surface an error box with the message and endpoint, and are logged to the console.
- **Onboarding Wizard Blocked the Whole UI**: The wizard overlay was appended to `<body>` with the `.wf-modal-overlay` class (`display: flex`, blurred backdrop) but was never hidden unless `open()` was called. When onboarding had already been completed, the app rendered permanently blurred and unclickable with an invisible modal. The container is now hidden at construction.
- **Onboarding Wizard Clobbered `config.toml`**: `finishOnboarding()` unconditionally overwrote `project.context`, destroying any hand-written project description on re-run. It now only sets the scenario default when the field is empty.
- **View Mode Buttons Had No Active State**: The `Split` button's highlight was hardcoded in `Header`, so clicking `Editor` or `Graph` changed the layout without updating any button. Active state and `aria-selected` are now derived from `appStore.viewMode`.
- **Note Selection Was a No-Op in Graph-Only View**: Selecting a note from the sidebar while the editor was hidden appeared to do nothing; it now falls back to `Split`.

## [3.3.0] - 2026-10-05

### Added
- **Enterprise Semantic Knowledge Graph & Stateful GraphRAG System (Phase 50)**:
  - **W3C SHACL Validation Schema (`src/wikiforge/config/shapes.ttl`)**: Created W3C SHACL shape constraints (`wfs:PermanentNoteShape`, `wfs:AgentShape`) for note identifiers, titles, ISO dates, markdown body, author agent IRI attributions, and typed relationship targets (`wf:supports`, `wf:contradicts`, `wf:refersTo`).
  - **Zettelkasten-to-RDF Converter (`src/wikiforge/semantics/markdown_to_rdf.py`)**: Built `ZettelToRDFConverter` parsing frontmatter YAML, persistent W3ID URI minting (`wfid:`), typed wikilinks (`[[predicate::target]]`), and Turtle RDF graph generation (`.ttl`).
  - **Neo4j Cypher Property Graph Exporter (`src/wikiforge/semantics/markdown_to_cypher.py`)**: Built `ZettelToCypherConverter` generating idempotent Neo4j Cypher scripts with label constraints, property setters, and typed relationships.
  - **Stateful GraphRAG Pipeline (`src/wikiforge/semantics/graph_rag_pipeline.py`)**: Implemented stateful `WikiForgeGraphRAG` engine powered by LangGraph / LangChain with nodes for Entity Extraction, Text-to-Cypher generation, Neo4j/Mock Cypher Execution, conditional error self-correction routing, and grounded synthesis with PROV-O provenance.
  - **Automated CI/CD Workflow (`.github/workflows/shacl_validation.yml`)**: Added GitHub Actions pipeline converting Markdown Zettelkasten notes to Turtle RDF, running PySHACL constraint validation, generating Cypher scripts, and uploading graph artifacts.
  - **Comprehensive Test Suite & Documentation**: Added unit tests in `tests/test_shacl.py`, `tests/test_converters.py`, and `tests/test_graph_rag.py`; created developer & operator manual in `docs/GRAPH_RAG.md`.

## [3.2.0] - 2026-10-02

### Added
- **Typed Schema System & Linting Engine (Ticket 1 / Phase 49)**:
  - **Shared KE Library (`scripts/ke_common.py`)**: Centralized multi-project resolution, TOML loading (`load_config`), page iterator (`iter_pages`), wikilink resolver (`resolve_wikilink` supporting `prefLabel` and `altLabel`), schema loader (`load_schema`), and `emit` output helper.
  - **Schema Linter (`scripts/schema_lint.py`)**: Validates wiki pages against `[schema]` definitions in `config.toml`, checking missing required fields (`SCH-001`), unknown relations for types (`SCH-002`), unresolved target wikilinks (`SCH-003`), relation domain/range mismatches (`SCH-004`), cycles in acyclic relations (`SCH-005`), and unknown page types in strict mode (`SCH-006`).
  - **Schema Inferrer (`scripts/schema_infer.py`)**: Scans existing wiki pages and auto-proposes a candidate `[schema]` TOML block to `stdout` or JSON envelope without modifying `config.toml`.
  - **Config Manager GUI Enhancement (`src/components/ConfigManager.ts`)**: Added a read-only "Schema (Read-Only)" tab displaying schema status, strict mode, and defined type schemas.
  - **Scenario Presets (`config/scenarios.toml`)**: Added sensible `[schema]` preset blocks for academic, thesis, business, research, and creative scenarios.
  - **Documentation & Skills**: Created `docs/SCHEMA.md`, updated `docs/AGENT.md`, `skills/wiki-ke-ontology/SKILL.md`, `Makefile` (`make schema-lint`, `make schema-infer`), `README.md`, `docs/TUTORIAL.md`, and `ROADMAP.md`.
  - **Test Suite**: Added test fixtures under `tests/fixtures/ke_wiki/` seeded with violations SCH-001 through SCH-006, and unit tests in `tests/test_schema_lint.py` and `tests/test_schema_infer.py`.

## [3.1.0] - 2026-09-29

### Added
- **Full Knowledge Engineering Suite (Phases 37, 44–48)**:
  - **Semantic Export (RDF / JSON-LD / Turtle)**: Built `scripts/export_semantic.py` exporting OKF v0.2 knowledge bases to standard W3C semantic graph formats (`output/wiki_export.jsonld`, `output/wiki_export.ttl`) for GraphDB / Protégé interoperability. Added `/export-semantic` skill command and `make export-semantic` target.
  - **Lightweight Ontology Rule Engine**: Built `scripts/ontology_rules.py` validating logical ontology constraints: Rule 1 (unlinked `Concept` notes), Rule 2 (direct circular dependencies A -> B -> A), and Rule 3 (human-verification actor requirement for `stable` status notes). Added `/ontology-check` skill command and `make ontology-check` target.
  - **Model Context Protocol (MCP) Server**: Native MCP server (`src/server/mcp_server.py`) exposing `search_wiki`, `get_concept_metadata`, and `get_line_anchored_citation` tools to external AI agent ecosystems via `make mcp-serve`.
  - **Knowledge Engineer Operating Manual**: Created `docs/KNOWLEDGE_ENGINEERING.md` detailing domain modeling, OKF v0.2 quality verification, semantic interoperability, and lifecycle concept drift management.
  - **Web UI & Control Panel Integration**: Registered `export_semantic` and `ontology_rules` tools in `SCRIPT_REGISTRY` and `buildCliArgs` in `src/server/agentServer.ts` for execution via Web UI tools modal.

## [2.9.0] - 2026-09-16

### Added
- **Complete Documentation Overhaul & 5-Phase Operator Workflow**:
  - Eliminated outdated/redundant proposal files (`docs/versioning_proposal.md`, `docs/wikimap.md`) to streamline the `docs/` folder.
  - Renamed and updated `docs/TECHNICAL_ARCHITECTURE.md` as the single technical reference for developers, covering system component topology, multi-provider LLM client, REST/SSE agent server, script execution engine, OKF v0.2, versioning & snapshot rollback engine (`scripts/versioning.py`), and multi-project management.
  - Redesigned `docs/TUTORIAL.md` (Guida Operativa dell'Utente) in clear plain language for non-technical users and content creators, detailing the 5-phase chronological workflow for building a dynamic knowledge base.
  - Updated `docs/THESIS_GUIDE.md` as a step-by-step concrete operator guide for Master's Thesis (Tesi Magistrale) creation with dual output (dynamic searchable wiki + printable PDF via Pandoc).
  - Restructured `README.md` with a clear audience-based document index and 5-phase operator pipeline summary.
  - Synchronized `ROADMAP.md` tracking all completed phases up to v2.9.0.

## [2.8.0] - 2026-09-14

### Added
- **Web UI Python Script Control Panel** (Phases 38–40):
  - Unified Script Control Panel accessible directly from the Web UI navigation header via the "🛠️ Tools" button.
  - Exposes all 15 Python CLI scripts (`conv2md.py`, `clip2md.py`, `notebooklm_import.py`, `migrate_to_okf.py`, `okf_lint.py`, `okf_log.py`, `okf_reindex.py`, `okf_stats.py`, `wiki_stats.py`, `maturity_calculator.py`, `check_docs_sync.py`, `suggest_tags.py`, `generate_thesis.py`, `export_thesis_pdf.py`, `wizard.py`) through categorized graphical menus (Ingestion, OKF Maintenance, Analysis & Metrics, Taxonomy, Thesis & Study, Wizard).
  - Dynamic parameter form component (`ToolsModal.ts`) generating typed input fields (text, number, select/dropdown, checkbox) for each tool.
  - Real-time terminal-like log console (`LogConsole.ts`) streaming Python stdout and stderr using Server-Sent Events (SSE) with process cancellation support and log export.
  - Secure child process execution engine in `src/server/agentServer.ts` (`GET /api/scripts/list`, `POST /api/scripts/execute`, `GET /api/files/download`) using `child_process.spawn('python3', ...)` with strict parameter validation and path containment against command injection.
  - Integration test suite in `tests/scriptControlPanel.test.ts` verifying endpoints, argument building, SSE streaming, and security safeguards.

## [2.7.0] - 2026-09-02

### Added
- Open Knowledge Format (OKF v0.2) Integration & Tooling Suite (Phase 35):
  - Downloaded/saved offline OKF v0.2 Specification in `docs/OKF_SPEC.md`.
  - Added `[okf]` and `[okf.migration]` sections in `config.toml` defining controlled vocabulary (`type`) and folder-to-type migration mapping.
  - One-shot migration script `scripts/migrate_to_okf.py` for transforming existing `wiki/` Markdown articles into valid OKF v0.2 frontmatter with `type`, `title`, `description`, `status`, `generated`, `verified`, and standardized `sources`.
  - Built `scripts/okf_lint.py` validator enforcing required frontmatter fields, ISO 8601 timestamps, actor conventions (<producer>/<version>, human:<id>, process:<id>), and reserved file conventions (`index.md` §8 OKF and `log.md` §9 OKF).
  - Built `scripts/okf_reindex.py` for OKF §8 compliant `index.md` generation (with bundle-root `okf_version: "0.2"`).
  - Built `scripts/okf_log.py` for OKF §9 compliant chronological change logging into `wiki/log.md`.
  - Built `scripts/okf_stats.py` for computing OKF bundle analytics (type distribution, trust tiers: unverified / machine-confirmed / human-reviewed, status, stale items).
  - Added Makefile convenience targets (`okf-validate`, `okf-lint`, `okf-reindex`, `okf-log`, `okf-stats`).
  - Added GitHub Actions workflow `.github/workflows/okf-validate.yml` for automated CI validation.
  - Updated `AGENT.md` and `skills/` skill packages (`wiki-curate`, `wiki-audit`, `wiki-ingest`) with OKF frontmatter schema, credibility signals, and OKF compliance checklist.

## [2.6.0] - 2026-08-28

### Added
- Modular Agent Skills Refactor (Phases 30–34):
  - Created `skills/` directory containing self-contained skill packages with YAML frontmatter metadata (`wiki-ingest`, `wiki-curate`, `wiki-audit`, `wiki-query`, `wiki-study`, `wiki-onboarding`).
  - Converted `AGENT.md` into a lightweight progressive disclosure router referencing `skills/`, reducing token footprint by 75–85% per session.
  - `.claude/skills/` integration and `make skills-link` target in `Makefile` for Claude Code compatibility.
  - Automated doc & skill consistency check script `scripts/check_docs_sync.py` integrated into pre-commit hooks, GitHub Actions CI, and `make docs-sync`.

## [2.5.0] - 2026-08-28

### Added
- NotebookLM-Inspired Study & Knowledge Synthesis Suite (Phase 29):
  - Passage-level grounding with `#L<start>-L<end>` line-anchor citations in frontmatter and wikilinks.
  - `/study-guide`: generates structured study guides with executive summaries, section breakdowns, glossaries, and self-assessment QA in `output/study-guide-*.md`.
  - `/quiz`: generates interactive multi-choice quizzes with answer keys and explanations in `output/quiz-*.md`.
  - `/mindmap`: generates hierarchical Markdown concept trees and JSON node-link mindmaps in `output/mindmap-*.md`.
  - `/audio-overview`: generates Host A / Host B conversational dialogue scripts in `output/audio-script-*.md` with optional TTS integration.
  - `/note` and `/promote-note`: scratchpad logging in `notes/` and promoting notes to full wiki articles.
  - `/deep-research`: multi-source synthesis reports with claim attribution matrix and knowledge gap analysis in `output/research-*.md`.

## [2.4.0] - 2026-08-28

### Added
- Editor action buttons (`src/components/editor/MarkdownEditor.ts`): **💾 Save & Close** and **✖ Cancel** in the editor header while editing, replacing the lossy Edit/Preview toggle. Save & Close persists changes and returns to preview; Cancel discards unsaved edits. `Ctrl/Cmd+S` quick-save unchanged. A **💾 Save** button is now always visible in the header (in preview it re-persists the note), and the "Saved to disk! 💾" confirmation is rendered after the vault refresh instead of being wiped by it.
- **Fix: line wrapping in the CodeMirror editor** (`EditorView.lineWrapping`): long single-line notes (e.g. links) used to stretch the editor to thousands of pixels, pushing the header action buttons off-screen in Edit mode. The editor now wraps lines and the header is hardened (`flex-wrap: wrap`, `min-width: 0`) so actions always stay visible.
- Wizard management in the Web UI (`src/components/chat/ChatDrawer.ts`): `/wizard` shortcut button, a wizard scenario selector (Academic/Thesis, Business KB, Competitive Research, Fiction/Worldbuilding, Existing Wiki) that launches `/wizard <scenario>` directly in chat, and updated welcome message listing `/wizard`.
- Real `/wizard` command support (`src/server/agentServer.ts`): `/wizard` lists the available scenarios; `/wizard <scenario>` runs the scenario workflow through the LLM in both streaming and non-streaming paths, with a structured fallback when a provider is unavailable.
- Expanded `tests/workflows.test.ts` covering the `/wizard` scenario list and scenario execution (44 total passing tests).

## [2.3.0] - 2026-08-28

### Added
- CodeMirror 6 Markdown Editor integration (`src/components/editor/MarkdownEditor.ts`): replaced raw `<textarea>` in edit mode with CodeMirror 6, featuring Markdown syntax highlighting, `[[wikilink]]` autocompletion menu, and keyboard shortcuts (`Ctrl/Cmd+S`, `Ctrl/Cmd+B`, `Ctrl/Cmd+I`).
- Real-Time LLM Response Streaming: Server-Sent Events (SSE) streaming on `/api/chat` and `ApiStorage.sendChatStream()`, with streaming handlers in `LlmClient` for Anthropic, OpenAI-compatible APIs, and Ollama. Responses stream chunk-by-chunk in `ChatDrawer` without UI flickering.
- Chat History Persistence: `ChatDrawer` preserves chat sessions across page reloads using `localStorage` (`wiki-forge:chat-history`), with a "Clear history" button in the drawer header.
- CSS Theme Architecture: extracted inline styles into `src/styles/theme.css` with CSS custom properties (`--bg-primary`, `--border-color`, `--accent-blue`, `--accent-button`) and modular component stylesheets (`sidebar.css`, `chat-drawer.css`, `editor.css`).
- Added unit & integration test suites in `tests/editorAutocomplete.test.ts` and `tests/streaming.test.ts` (42 total passing tests).

## [2.2.0] - 2026-08-28

### Added
- Real Multi-Provider LLM Integration (`src/server/llmClient.ts`): supports OpenCode CLI (`opencode`), Anthropic API (`claude-3-5-sonnet`), OpenAI-compatible REST endpoints (`gpt-4o`), and local Ollama (`llama3`).
- Configurable `[agent.llm]` section in `config.toml` supporting provider selection, model selection, timeouts, and environment-based API key references.
- System prompt integration reading `AGENT.md` guidelines and project context dynamically for chat completions and workflows.
- Real Workflow Command Engine (`/compile`, `/audit`, `/reindex`, `/consult`, `/trace`) in `AgentServer` performing real disk ingestion, raw source renaming (`_COMPILED.md`), broken link/orphan audit, and automatic index writing.
- Security Hardening: Path traversal containment on `POST /api/wiki/save` and `POST /api/wiki/attach` returning HTTP 400 Bad Request on invalid paths; HTML sanitization in `src/core/utils/html.ts` and `src/core/utils/markdown.ts` neutralizing XSS payloads; message size limits (50,000 characters).
- Comprehensive test suites in `tests/llmClient.test.ts`, `tests/workflows.test.ts`, and `tests/security.test.ts` (26 total unit/integration tests).

### Changed
- Updated `ROADMAP.md` tracking Phases 23, 24, and 25 as ✅ Done.
- Updated `TUTORIAL.md` and `README.md` with multi-provider LLM configuration guides and security architecture details.

## [2.1.0] - 2026-08-28

### Added
- Phase 22 implementation: Interactive OpenCode Chat & Persistence Layer.
- Decoupled Backend Agent Server (`src/server/agentServer.ts`) providing REST endpoints (`/api/wiki/notes`, `/api/wiki/save`, `/api/wiki/attach`, `/api/chat`).
- Vite Dev Server plugin (`agentApiPlugin`) in `vite.config.ts` handling `/api` requests seamlessly during development and preview.
- `ApiStorage` class in `src/storage/ApiStorage.ts` implementing `IStorage` interface with live server API communication and static `FileStorage` fallback.
- `ChatDrawer` component in `src/components/chat/ChatDrawer.ts` with OpenCode agent workflow shortcuts (`/consult`, `/compile`, `/audit`, `/trace`, `/reindex`).
- `AttachModal` component in `src/components/chat/AttachModal.ts` enabling one-click response attachment to wiki notes.
- Direct editor file saving with visual confirmation ("Saved to disk! 💾") and automatic real-time re-indexing of graph nodes and backlinks.
- Integration test suite in `tests/agentServer.test.ts` verifying all REST API endpoints and storage adapters.

### Changed
- Updated `ROADMAP.md` marking Phase 22 as ✅ Done.
- Updated `README.md` and `TUTORIAL.md` with complete documentation for OpenCode Chat, API endpoints, and direct file saving.

## [2.0.0] - 2026-08-27

### Added
- Complete Command Reference system in `AGENT.md` (v2.0) with 15+ atomic commands (`ingest`, `new-article`, `merge`, `split`, `stub`, `audit`, `reindex`, `stats`, `export`, `trace`, etc.).
- `TUTORIAL.md` additions: §11 Command Cheat Sheet, §12 Troubleshooting, and §13 Long-Term Care.
- Standard article template `templates/article.md`.
- `CHANGELOG.md` for release and version tracking.
- `wiki_stats.py` script for metrics calculation and `METRICS.md` generation.
- `clip2md.py` script for web page clipping into Markdown.
- GitHub Actions workflow (`.github/workflows/test.yml`) for `conv2md.py` testing.
- Pre-commit hook configuration (`.pre-commit-config.yaml`).

### Changed
- Expanded `config.toml` with `[agent]`, `[naming]`, `[export]`, and `[webclip]` settings.
- Enhanced `Makefile` with targets (`audit`, `stats`, `reindex`, `clean-output`, `export-json`, `lint`, `help`).
- Updated `.gitignore` to cover build artifacts, output logs, and environment files.
- Updated `ROADMAP.md` tracking phases 0–20.

## [1.0.0] - 2026-04-29

### Added
- Initial release of `wiki-forge` template.
- Decoupled converter script (`conv2md.py` & `run_convert.sh`).
- Basic `AGENT.md` operating manual (macro-workflows: compile, consult, audit).
- Config-driven setup via `config.toml`.
- Docker support (`Dockerfile`, `docker-compose.yml`).
