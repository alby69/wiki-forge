---
type: Concept
title: "Superficie funzionale: core, opzionale, congelata"
description: "Fase 121 — proposta per approvazione umana. Questo documento classifica la"
resource: docs/architettura/SURFACE.md
tags: [scope/docs, layer/generated, area/architettura, lang/it]
status: draft
generated:
  by: process:docs-to-wiki
  at: "2026-11-26T00:00:00Z"
sources:
  - id: source-docs-architettura-surface-md
    resource: docs/architettura/SURFACE.md
    title: "Superficie funzionale: core, opzionale, congelata"
    author: human:alby69
---
# Superficie funzionale: core, opzionale, congelata

**Fase 121 — proposta per approvazione umana.** Questo documento classifica la
superficie del repository senza spostare né rimuovere alcun file: ogni modifica
strutturale resta **in attesa di approvazione umana**. Le tabelle e il testo
discorsivo qui sotto esprimono decisioni di progetto `human-reviewed`, non
affermazioni compilate da una fonte in `raw/`: per questo non recano ancore
`[^src:ID#Lx-Ly]` e `wf check docs` le tratta come prosa, non come claim.

Il flusso che l'utente deve poter completare senza leggere documentazione
tecnica è: **aggiungi fonte** (`raw/` + `/compile`) → **rivedi le affermazioni**
(Review Studio, ancore `[^src:ID#Lx-Ly]`, `status: draft` → `stable`) →
**controlla** (`wf check <cartella>` o `npm run wf:check -- <cartella>`).

## Core (obbligatorio, sempre verificato da `npm run verify`)

| Superficie | Ruolo nel flusso |
|---|---|
| `src/shared/domain/` (OKF v0.2, citazioni, `compileResponse`) | Formato note, ancore e validazione della risposta del modello |
| `src/backend/server/services/compileService.ts`, `claimAnchoring.ts`, `reviewService.ts` | Compilazione lossless, ancoraggio by-code, gate `unsupported-claim` |
| `src/backend/server/services/contradictionService.ts`, `evaluationPipeline.ts` | Confronto affermazioni, valutazione onesta |
| `src/backend/server/retrieval/retrieverPort.ts`, `agentServer.ts`, bus e moduli | Retriever ibrido e kernel applicativo |
| `src/frontend/components/review/ReviewStudio.ts` | Revisione umana e apertura del passo sorgente |
| `bin/wf-check.mjs`, `scripts/wfCheckCore.mjs`, `bin/wf.ts` | Controllo read-only su qualsiasi vault Obsidian |
| `scripts/run_eval_e2e.mjs`, `tests/eval/` | Gate di regressione su risposte, tool, compilazione e contraddizioni |
| `.github/workflows/ci.yml`, `vault-check.yml`, `eval-nightly.yml` | Verifica continua e trend notturno |

## Opzionale (attivabile, mai richiesto dal flusso core)

| Superficie | Attivazione | Note |
|---|---|---|
| `src/backend/wikiforge/integrations/notebooklm/`, `scripts/notebooklm_*.py` | `[integrations.notebooklm] enabled = true` + extra `requirements-notebooklm.txt` | **Congelata** in modalità draft-only (Fase 114): smoke live con credenziali Google differita a operatore |
| Provider cloud LLM (`config/config.toml`) | chiave API | Il compile accetta un client LLM iniettabile; in assenza di chiave resta disponibile la verifica deterministica |
| Pack di dominio (`packs/`, `wf pack`) | installazione esplicita | Sei pack con lint OKF, SHACL ed eval set |
| Studio didattici (`Study`, `Slides`, `Audio`, esportazioni accademiche) | comandi utente | Generano artefatti derivati, non richiesti per la prima affermazione verificata |
| Collaborazione multiutente, ACL, presence | configurazione istanza | Non necessaria per l'uso personale local-first |

## Congelata (nessuna nuova funzionalità; rimozione solo dopo approvazione)

Le seguenti aree restano **presenti e funzionanti**, ma sono congelate: non
ricevono nuove funzionalità né dipendenze obbligatorie, e **non vengono spostate
o rimosse senza approvazione umana esplicita**.

| Area congelata | Stato / nota |
|---|---|
| **Neo4j / grafo esterno** (`docker-compose.yml`, connettori Neo4j) | Il grafo core resta determinista e local-first (`WikiGraphDto`, `defaultRetriever`) |
| **Motore SLM locale CPU-only** (`llama-cpp-python`, `models/`, upload GGUF) | Provider additivo, non richiesto dal compile né da `wf check` |
| **Collaborazione multiutente** | Store ACL, presenza, merge, UI revisioni collaborativa |
| **Pack di dominio** | Installazione/creazione di nuovi verticali |
| **`src-tauri/`** | Shell desktop sperimentale |
| **`extension/`** | Estensione browser sperimentale |
| **Export accessori** | DOCX, sito statico, PDF tesi, MP3/MP4/slide, Bibliography/CSL |
| **Pipeline Gemini Notebook** | Fase 114, draft-only, congelata come sopra |

## Decisione richiesta

Prima di spostare, disabilitare o rimuovere una delle superfici congelate serve
un'approvazione umana che indichi: (a) quali aree rimuovere, (b) se conservare
test e documentazione storica, (c) quale versione di release annota il cambio.
Fino ad allora `npm run verify` e tutte le baseline restano invariate.
