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

L'integrazione ha due lati, entrambi **opzionali**:

1. **Export read-only** (`scripts/notebooklm_sync.py`) di un notebook in
   `raw/notebooklm/<notebook_id>/`:
   - una nota Markdown per ogni fonte, con frontmatter OKF `status: draft` e
     `trust: untrusted`;
   - `manifest.json` con `notebook_id`, `source_id`, SHA-256 del testo originale
     e di quello redatto, citazioni **non verificabili** marcate `unresolved`;
   - `README.md` con i passi successivi.
2. **Pipeline draft-only** (`scripts/notebooklm_pipeline.py`) per creare un
   notebook e gestirne il ciclo di vita:
   - `notebooks.create` / `list` (riusa un notebook con lo stesso titolo invece
     di crearne un duplicato);
   - fonti `add_url` (con guardia SSRF), `add_text` (segreti redatti **prima**
     dell'invio), `add_file`, `wait_until_ready`, con cap `max_sources`;
   - `research` fast/deep + `wait_for_completion` e auto-import;
   - `chat.ask` con persona opzionale; risposta e citazioni finiscono in una
     nota `draft`/`untrusted` con citazioni `unresolved`;
   - `notes.create`;
   - `artifacts.generate_*` (`audio`, `video`, `slide_deck`, `infographic`,
     `quiz`, `flashcards`, `report`, `data_table`) e `mind_maps.generate`, con
     `wait_for_completion` e `download_*` in `artifacts/`;
   - mapping degli artefatti: mind map → nota con `[[wikilink]]`, quiz/flashcard
     → study mode, slide → `wiki-slides`, media/CSV → source raw con nota di
     collegamento;
   - `reimport` produce un piano (`reimport.json`) con i gate
     `/compile`, `okf_lint`, `shacl`, `/verify-citations`, `ke_maturity`,
     `/reindex` e `set_stable` **bloccato**.

L'integrazione **non scrive mai** in `wiki/`, non promuove note a `stable`, non
applica changeset e non modifica `AGENT.md`. Dopo l'export si prosegue con il
flusso normale: `/compile`, `okf_lint`, `shacl`, `/verify-citations`,
`/reindex`.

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
   max_sources = 50
   ```

   ```bash
   export WIKIFORGE_NOTEBOOKLM_ENABLED=1
   # opzionale: cap delle fonti per notebook (default 50, massimo 500)
   export WIKIFORGE_NOTEBOOKLM_MAX_SOURCES=50
   ```

4. Verifica lo stato (nessuna chiamata di rete):

   ```bash
   python scripts/notebooklm_sync.py --status --json
   ```

5. Esporta:

   ```bash
   python scripts/notebooklm_sync.py --notebook-id <ID> --json
   ```

## Configurazione manuale (checklist)

Questi passaggi sono **manuali** perché richiedono credenziali Google reali e
usano API non ufficiali. Non vanno eseguiti in CI e non vanno schedulati.

### A. Setup locale (una tantum)

- [ ] Usa un **account Google dedicato** (consigliato: il master token ha
      accesso completo all'account; non usare l'account personale principale).
- [ ] Installa l'extra opzionale fuori dal core:
      `pip install -r requirements-notebooklm.txt`
- [ ] Autentica **fuori dal repository** (scegli una sola modalità):
  - profilo locale: `notebooklm login` (browser), poi verifica con
    `notebooklm auth check`; opzionale `notebooklm login --profile <nome>`;
  - oppure variabile d'ambiente: `export NOTEBOOKLM_HOME="$HOME/.notebooklm"`
    (directory `0700`, file credenziali `0600`);
  - oppure secret manager/CI locale: `NOTEBOOKLM_AUTH_JSON='...'` (solo in env,
    **mai** in `config.toml`, nel repo, nei log o nel changelog).
- [ ] Abilita esplicitamente la feature (default = off):
  - `config/config.toml`: `[integrations.notebooklm] enabled = true`, oppure
  - `export WIKIFORGE_NOTEBOOKLM_ENABLED=1`.
- [ ] Conferma il cap sorgenti (default 50, max 500):
      `WIKIFORGE_NOTEBOOKLM_MAX_SOURCES=50` o `max_sources` in config.
- [ ] Verifica readiness offline (nessuna rete, nessun secret stampato):
  ```bash
  python scripts/notebooklm_pipeline.py --action status --json
  python scripts/notebooklm_pipeline.py --action preflight --json
  ```
  `ready_for_live_smoke` deve diventare `true` solo quando pacchetto, flag e
  auth sono configurati.

### B. Smoke live manuale (fuori CI, notebook usa-e-getta)

Esegui su un notebook di prova **usa-e-getta**. Se un'operazione non idempotente
resta in stato `unknown`, **non** ripetere alla cieca: riconcilia manualmente e
usa `--force` solo dopo la verifica.

- [ ] `python scripts/notebooklm_pipeline.py --action create --title "Wiki-Forge smoke" --json`
- [ ] `python scripts/notebooklm_pipeline.py --action add-url --notebook-id <ID> --url https://example.com --json`
- [ ] `python scripts/notebooklm_pipeline.py --action add-text --notebook-id <ID> --title "Smoke text" --text "contenuto di prova" --json`
- [ ] (opzionale) `--action add-file --notebook-id <ID> --file <path locale>`
- [ ] `python scripts/notebooklm_pipeline.py --action wait-source --notebook-id <ID> --source-id <SOURCE_ID> --json`
- [ ] `python scripts/notebooklm_pipeline.py --action research --notebook-id <ID> --query "smoke test" --depth fast --json`
- [ ] `python scripts/notebooklm_pipeline.py --action ask --notebook-id <ID> --question "Riassumi le fonti" --json`
- [ ] `python scripts/notebooklm_pipeline.py --action artifact --notebook-id <ID> --kind report --json`
- [ ] `python scripts/notebooklm_pipeline.py --action export --notebook-id <ID> --json`
- [ ] `python scripts/notebooklm_pipeline.py --action reimport --notebook-id <ID> --json`

Controlli di accettazione (tutti obbligatori):

- [ ] output solo sotto `raw/notebooklm/<notebook_id>/` (nessuna scrittura in
      `wiki/`);
- [ ] note/manifest con `status: draft`, `trust: untrusted`,
      `auto_stable: false`;
- [ ] citazioni NotebookLM marcate `unresolved` (nessuna ancora OKF inventata);
- [ ] `reimport.json` contiene i gate e `set_stable` è `blocked`;
- [ ] nessun secret in file esportati/log/repo.

### C. Promozione manuale (gates normali wiki-forge)

`reimport` non compila né indicizza: esegui i gate normali e promuovi a `stable`
solo dopo revisione umana.

- [ ] `/compile` (o il flusso di compilazione del progetto)
- [ ] `python scripts/okf_lint.py <wiki>`
- [ ] `python scripts/validate_shacl.py <wiki>`
- [ ] `/verify-citations`
- [ ] `python scripts/ke_maturity.py`
- [ ] `/reindex`
- [ ] revisione umana → solo allora `status: stable` (mai automatico)

### Cosa NON fare

- Non committare credenziali, cookie, token o `NOTEBOOKLM_AUTH_JSON`.
- Non abilitare lo scheduling (il job è dichiarato non schedulabile).
- Non usare `--force` senza riconciliazione manuale di un'operazione `unknown`.
- Non promuovere automaticamente a `stable` e non scrivere in `wiki/` dal
  pipeline.

## Pipeline end-to-end

Tutte le azioni accettano `--json`; `status`, `list` ed `export` non mutano il
remoto, mentre le altre scrivono solo in `raw/notebooklm/`. Il default è
`status` (nessuna chiamata di rete).

```bash
# stato e capability (offline, nessuna rete/credenziale)
python scripts/notebooklm_pipeline.py --action status --json

# readiness per smoke live manuale (offline, nessuna rete/credenziale)
python scripts/notebooklm_pipeline.py --action preflight --json

# crea o riusa un notebook con lo stesso titolo
python scripts/notebooklm_pipeline.py --action create --title "AI Research" --json

# fonti: URL validato, testo redatto, file locale
python scripts/notebooklm_pipeline.py --action add-url --notebook-id <ID> \
  --url https://example.com/paper
python scripts/notebooklm_pipeline.py --action add-text --notebook-id <ID> \
  --title "Interview" --text-file sources/interview.txt
python scripts/notebooklm_pipeline.py --action add-file --notebook-id <ID> \
  --file sources/paper.pdf

# research e sintesi
python scripts/notebooklm_pipeline.py --action research --notebook-id <ID> \
  --query "quantum error correction" --depth deep
python scripts/notebooklm_pipeline.py --action ask --notebook-id <ID> \
  --question "Quali sono i risultati principali?" --persona "revisore critico"

# artefatti e mapping
python scripts/notebooklm_pipeline.py --action artifact --notebook-id <ID> \
  --kind report --instructions "briefing per la tesi"
python scripts/notebooklm_pipeline.py --action mind-map --notebook-id <ID>

# piano di reimport (nessuna scrittura in wiki/, stable bloccato)
python scripts/notebooklm_pipeline.py --action reimport --notebook-id <ID> --json
```

Output tipici: `manifest.json`, note `.md` `draft`, `artifacts/<kind>-<id>.<ext>`
con sidecar `.meta.json`, `reimport.json`. `reimport` non esegue `/compile` né
`/reindex`: elenca i gate e lascia `set_stable` in stato `blocked`. La smoke
live con un notebook reale va eseguita **fuori dalla CI** e non è mai un gate di
`npm run verify`.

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
- Il testo passato a `add-text` viene redatto con `redact_secrets` **prima**
  dell'invio al servizio remoto e prima di ogni scrittura locale.
- I segreti nel testo esportato vengono redatti con `redact_secrets`; il
  contenuto resta `untrusted` per il confine di turno.
- Il numero di fonti per notebook è limitato da `max_sources` (default 50,
  massimo 500) per evitare upload accidentali e superamenti di quota.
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

The optional pipeline (`scripts/notebooklm_pipeline.py`) covers
`notebooks.create`/`list` (reusing a notebook with the same title), URL/text/file
sources, fast/deep research, `chat.ask` with citations, `notes.create`,
`artifacts.generate_*` (audio, video, slide deck, infographic, quiz, flashcards,
report, data table), `mind_maps.generate`, `wait_for_completion` and downloads.
Mind maps become notes with `[[wikilinks]]`; quiz/flashcards point to study mode
and slide decks to `wiki-slides`. `reimport` only writes a checklist and keeps
`set_stable` blocked.

Outputs land only in `raw/notebooklm/<notebook_id>/` as `draft` / `untrusted`.
The integration never writes to `wiki/`, never auto-promotes to `stable`, blocks
replays of non-idempotent operations left `unknown`, validates source URLs,
redacts text sources before upload, enforces `max_sources`, and redacts secrets.
NotebookLM citations are kept explicitly `unresolved` rather than fabricated as
OKF line anchors. The live smoke test needs real Google credentials and stays
outside CI.
