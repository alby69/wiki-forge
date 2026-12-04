---
type: Playbook
title: "Gemini Notebook (NotebookLM) — integrazione opzionale"
description: "Argomenti: notebooklm, gemini notebook, notebooklm-py, integrazione, raw, draft, provenance, opzionale"
resource: docs/guida/GEMINI_NOTEBOOK.md
tags: [scope/docs, layer/generated, area/guida, lang/it]
status: stable
generated:
  by: process:docs-to-wiki
  at: "2026-11-26T00:00:00Z"
sources:
  - id: source-docs-guida-gemini-notebook-md
    resource: docs/guida/GEMINI_NOTEBOOK.md
    title: "Gemini Notebook (NotebookLM) — integrazione opzionale"
    author: human:alby69
---
# Gemini Notebook (ex NotebookLM) — integrazione opzionale

> **Stato:** opzionale e **disattivata di default**. Il core local-first
> (`kg-api`, `defaultRetriever`, OKF v0.2) non dipende da questa integrazione e
> `npm run verify` resta verde senza credenziali Google e senza il pacchetto
> `notebooklm-py`.

## Cosa fa

Esporta in sola lettura un notebook Gemini Notebook in
`raw/notebooklm/<notebook_id>/`:

- una nota Markdown per ogni fonte, con frontmatter OKF `status: draft` e
  `trust: untrusted`;
- `manifest.json` con `notebook_id`, `source_id`, SHA-256 del testo originale e
  di quello redatto, citazioni **non verificabili** marcate come `unresolved`;
- `README.md` con i passi successivi.

L'integrazione **non scrive mai** in `wiki/`, non promuove note a `stable` e non
applica changeset. Dopo l'export si prosegue con il flusso normale:
`/compile`, `okf_lint`, `shacl`, `/verify-citations`, `/reindex`.

## Abilitazione

1. Installa l'extra opzionale (fuori dal gate CI):

   ```bash
   pip install -r requirements-notebooklm.txt
   ```

2. Configura l'autenticazione in un profilo dedicato, fuori dal repository:

   ```bash
   export NOTEBOOKLM_HOME="$HOME/.notebooklm"
   # oppure NOTEBOOKLM_AUTH_JSON='...' (mai in config.toml o nel repo)
   ```

3. Abilita il flag in `config/config.toml` **oppure** via ambiente:

   ```toml
   [integrations.notebooklm]
   enabled = true
   export_dir = "raw/notebooklm"
   profile = "default"
   ```

   ```bash
   export WIKIFORGE_NOTEBOOKLM_ENABLED=1
   ```

4. Verifica lo stato (nessuna chiamata di rete):

   ```bash
   python scripts/notebooklm_sync.py --status --json
   ```

5. Esporta:

   ```bash
   python scripts/notebooklm_sync.py --notebook-id <ID> --json
   ```

## Sicurezza e limiti

- Il pacchetto `notebooklm-py` usa API Google non ufficiali e non documentate:
  rate limit, cambi di quota e rotture di versione sono possibili. Gli errori
  sono restituiti con codici stabili (`disabled`, `not-installed`,
  `auth-required`, `non-idempotent-replay`).
- Le operazioni remote non idempotenti (`create`, aggiunta fonti, generazione
  artefatti) sono registrate in `_notebooklm_state.json`. Se un tentativo resta
  `unknown`, un nuovo tentativo viene bloccato: serve una riconciliazione
  manuale e `--force`.
- Gli URL delle fonti passano da `validate_url` (solo `http/https`, niente
  loopback, range privati o metadata endpoint).
- I segreti nel testo esportato vengono redatti con `redact_secrets`; il
  contenuto resta `untrusted` per il confine di turno.
- Il job **non è schedulabile**: senza un refresh di autenticazione robusto uno
  schedule fallirebbe in modo silenzioso.
- Le citazioni di NotebookLM non sono ancora OKF: non vengono inventate
  `[^src:ID#Lx-Ly]`, restano `unresolved` fino a verifica umana.

---

# English — optional Gemini Notebook interop

The adapter is **off by default** and never part of the core dependency set.
Install `requirements-notebooklm.txt`, configure `NOTEBOOKLM_HOME` or
`NOTEBOOKLM_AUTH_JSON` outside the repository, enable
`[integrations.notebooklm].enabled`, then run
`python scripts/notebooklm_sync.py --notebook-id <ID> --json`.

Outputs land only in `raw/notebooklm/<notebook_id>/` as `draft` / `untrusted`.
The integration never writes to `wiki/`, never auto-promotes to `stable`, blocks
replays of non-idempotent operations left `unknown`, validates source URLs, and
redacts secrets. NotebookLM citations are kept explicitly `unresolved` rather
than fabricated as OKF line anchors.
