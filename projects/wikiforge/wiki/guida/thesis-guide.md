---
type: Playbook
title: "Guida Operativa — Tesi Magistrale e Knowledge Base Dinamica"
description: "Wiki-Forge trasforma la preparazione della tesi di laurea da un processo lineare e statico (lettura PDF → appunti sparsi → stesura capitoli) in un sistema…"
resource: docs/guida/THESIS_GUIDE.md
tags: [scope/docs, layer/generated, area/guida, lang/it]
status: stable
generated:
  by: process:docs-to-wiki
  at: "2026-11-26T00:00:00Z"
sources:
  - id: source-docs-guida-thesis-guide-md
    resource: docs/guida/THESIS_GUIDE.md
    title: "Guida Operativa — Tesi Magistrale e Knowledge Base Dinamica"
    author: human:alby69
---
# Guida Operativa — Tesi Magistrale e Knowledge Base Dinamica

> **Metodologia guidata per la costruzione di una Tesi Magistrale come Knowledge Base dinamica consultabile ed elaborato PDF finale per la stampa tramite Interfaccia Grafica (Web UI).**

Wiki-Forge trasforma la preparazione della tesi di laurea da un processo lineare e statico (lettura PDF → appunti sparsi → stesura capitoli) in un **sistema cognitivo dinamico ed evolutivo** gestito tramite un'interfaccia visiva semplice ed intuitiva, concepita per operatori non tecnici.

Più che un mero automatismo per scrivere più in fretta, questa architettura è un **framework di Knowledge Management (KM) aumentato**: si documenta e si struttura il *processo* di ricerca con lo stesso rigore riservato al contenuto. Il salto di paradigma è netto — si passa dall'**Information Retrieval** (cercare risposte temporanee dentro i documenti) al **Knowledge Engineering** (costruire attivamente una base di conoscenza strutturata, validata e durevole).

La tesi risultante possiede una **doppia natura**:
1. **Versione Dinamica & Incrementale**: Una wiki interconnessa in formato Markdown consultabile tramite l'interfaccia grafica Web UI, interrogabile in tempo reale, continuamente aggiornabile con nuove fonti e quesiti di ricerca.
2. **Versione Statica & Stampabile**: Un documento unificato compilabile in PDF ad alta qualità tipografica con un solo clic, pronto per la stampa e la consegna accademica.

Questa doppia natura riprende, in chiave digitale, il **modello di creazione della conoscenza di Nonaka & Takeuchi (SECI)**: la conoscenza tacita delle fonti viene *socializzata* ed *esternalizzata* in note esplicite, poi *combinata* in una knowledge base strutturata e infine *internalizzata* come sapere personale.

---

## 1. Il Paradigma: da Information Retrieval a Knowledge Engineering

Anziché limitarsi a interrogare i documenti originali tramite RAG passeggero (risposte temporanee in chat che vengono perse), **ogni nuova domanda di ricerca, ogni analisi comparativa e ogni sintesi generano nuove pagine Wiki persistenti**. La conoscenza non viene ricalcolata da zero a ogni domanda (come nel RAG), ma viene **cristallizzata** ("Compiled Knowledge") in file Markdown interconnessi: ogni interazione migliora la base di conoscenza in modo incrementale.

```
    [ 📥 Fonti Primarie: PDF, Paper, Libri salvati ]
                           │
                           ▼ (Pulsante 📥 1. Carica nella Web UI)
    [ 📄 Testo Convertito ed Elaborabile ]
                           │
                           ▼ (Pulsante ⚡ 2. Compila nella Web UI)
    [ 🗂️ Knowledge Base Dinamica in wiki/ (OKF v0.2) ]
                           │
                           ▼ (Chat 💬 3. Chiedi: /consult, /deep-research, /trace)
    [ 💬 Risposte, Sintesi & Nuove Note in wiki/sintesi/ ]
                           │
                           ▼ (Pulsante "Calcola Maturità" o /maturity)
    [ 📊 Selezione Pagine Mature (maturità >= 50) ]
                           │
                           ▼ (Comando /thesis-chapter nella Chat)
    [ 📜 Bozza Unificata Tesi in output/thesis_compiled.md ]
                           │
                           ▼ (Script "Export Thesis to PDF" + ▶ Run Tool in 🛠️ Strumenti)
    [ 🎓 PDF Finale Stampabile in output/thesis_final.pdf ]
```

---

## 2. Analisi Comparata: NotebookLM vs. Wiki-Forge

La scelta degli strumenti è essa stessa parte della metodologia. Wiki-Forge non sostituisce NotebookLM: i due coprono fasi diverse del ciclo SECI.

### 2.1 NotebookLM — Il paradigma RAG "classico" ed effimero

NotebookLM è eccellente per l'esplorazione iniziale, ma mostra limiti strutturali quando si scala verso la sintesi comparativa.

**Punti di forza**
- **Multimodalità e facilità**: ingestione immediata di PDF, audio e siti web.
- **Audio Overview**: utile per "internalizzare" i concetti durante gli spostamenti.
- **Grounding**: citazioni precise all'interno del singolo silos (notebook).

**Punti di debolezza (il problema dei silos)**
- **Frammentazione**: NotebookLM non fa "dialogare" nativamente due notebook separati.
- **Il "collettore" è un RAG passivo**: esportare i riassunti in un terzo notebook crea un classico sistema Retrieval-Augmented Generation. Il modello "pesca" chunk di testo simili, ma non *comprende* la struttura logica del dibattito tra gli autori.
- **Mancanza di persistenza strutturale**: le chat sono effimere. Non si costruisce un "capitale strutturale", si hanno solo conversazioni.

### 2.2 Wiki-Forge e il paradigma "LLM Wiki" nell'Interfaccia Grafica

Wiki-Forge implementa il paradigma reso popolare da Andrej Karpathy (2026) noto come **"LLM Wiki"**: invece di trattare l'LLM come un oracolo a cui fare domande "usa e getta", lo si tratta come un **Knowledge Engineer** — un assistente di ricerca che mantiene una wiki persistente gestibile interamente tramite l'interfaccia grafica Web UI.

**Punti di forza**
- **Conoscenza compilata (Compiled Knowledge)**: la conoscenza viene *cristallizzata* in file Markdown interconnessi (`wiki/`) e cresce in modo incrementale.
- **Struttura OKF (Open Knowledge Format)**: standard che consentono un controllo rigoroso dei metadati senza complicare l'esperienza dell'utente.
- **Funzioni da Knowledge Engineer accessibili via UI e Chat**:
  - **Validazione Competency Questions (`/validate-cq` / KE Workbench 🧠)**: cruciale per le HR. In ingegneria ontologica le CQ validano se la base di conoscenza risponde ai requisiti; in ambito HR mappano i **Dizionari delle Competenze**.
  - **Validazione SHACL**: garantisce che le note rispettino vincoli formali (es. "Ogni autore deve avere una teoria associata"), simulando la *Data Governance* aziendale.
  - **GraphRAG & Navigazione Visuale nel Grafo**: non cerca solo parole chiave, ma naviga i concetti nella vista **🕸️ Graph** e nell'editor affiancato **◧ Split**.
- **Output accademico in un clic**: integrazione per compilare la wiki direttamente in un PDF formattato per la tesi dal menu **🛠️ Strumenti**.

---

### 2.3 La scelta progettuale: il sistema ibrido a due stadi

La soluzione migliore non è "o l'uno o l'altro", ma un **workflow ibrido a due stadi** che rispecchia il modello SECI:

1. **Stadio 1 — Esplorazione e Internalizzazione (NotebookLM)**
   Si usa NotebookLM per "bonificare" il materiale grezzo: si caricano i libri dei vari autori e si generano FAQ, timeline e riassunti. Ruolo: strumento di *Discovery* e sintesi rapida.
2. **Stadio 2 — Ingegnerizzazione e Combinazione (Wiki-Forge Web UI)**
   Si importano le note strutturate da NotebookLM nella finestra di caricamento **📥 1. Carica** o via "Importa NotebookLM" nel menu **🛠️ Strumenti**. L'agente della Web UI legge queste note e, invece di limitarsi a chattare, le *compila* nella wiki (`wiki/`): collega ipertestualmente, risolve le contraddizioni tra autori e tagga le competenze. Ruolo: *Consolidation* e creazione di Capitale Intellettuale.

---

## 3. Flusso di Lavoro Cronologico dell'Operatore in 5 Fasi nella Web UI

### Fase 1: Inizializzazione del Vault Tesi
1. **Configurazione del progetto**:
   Imposta il titolo e il contesto della tesi nella finestra **⚙️ Config** dell'interfaccia grafica Web UI.
2. **Wizard Accademico**:
   Attiva lo scenario dedicato alla tesi selezionando "Academic Thesis" dal menu oppure inviando il comando nella chat:
   ```text
   /wizard academic
   ```
3. **Struttura visiva delle cartelle della tesi**:
   L'agente organizzerà la barra laterale (`wiki/`) nelle seguenti sottocartelle tematiche:
   - `wiki/fonti/`: Schede sintetiche dei libri e paper esaminati.
   - `wiki/concetti/`: Nodi concettuali e teorici del knowledge graph (es. `[[lavoro-alienato]]`, `[[llm-os]]`).
   - `wiki/sintesi/`: Risposte articolate e confronti generati dalle domande di ricerca.
   - `wiki/domande/`: Tracciamento delle domande aperte e dei quesiti del relatore.
   - `wiki/capitoli/`: Bozze dei capitoli veri e propri della tesi (`00` fino a `07`).

---

### Fase 2: Ingestione e Conversione della Letteratura

Questa fase corrisponde allo **Stadio 1 (Discovery)** del workflow ibrido: si raccoglie e si "bonifica" il materiale grezzo.

1. Deposita i file PDF/EPUB dei paper e libri della bibliografia cliccando sul pulsante **📥 1. Carica** nella barra in alto.
2. Avvia la conversione automatica ed estrazione dei concetti cliccando sul pulsante **⚡ 2. Compila**.
3. Se hai appunti o schede di studio generati su Google NotebookLM, importali selezionando "Importa NotebookLM" dal menu **🛠️ Strumenti** oppure incollandoli nella chat.

---

### Fase 3: Compilazione Incrementale e Consultazione Dinamica

Questa fase corrisponde allo **Stadio 2 (Consolidation)**: le note grezze diventano knowledge base strutturata.

1. **Compilazione iniziale**:
   Clicca **⚡ 2. Compila** (oppure invia `/compile` nella chat). L'agente estrarrà i concetti, aggiungerà l'intestazione OKF v0.2, collegherà le pagine con `[[wikilink]]` e renderà visibili i collegamenti nel grafo.

2. **Interrogazione e Navigazione Web UI**:
   - Esplora il grafo delle relazioni tra autori e concetti nella vista **🕸️ Graph** o nella vista affiancata **◧ Split**.
   - Usa `/consult "In che modo Amodei e Graeber analizzano l'evoluzione del lavoro?"` nella chat **💬 3. Chiedi** per generare confronti sintetici che si convertono in nuove pagine wiki tramite il tasto **📌 Salva nella Wiki**.
   - Verifica la precisione delle affermazioni con il comando `/trace "claim di ricerca"` ottenendo il tracciamento al paragrafo e riga sorgente (`#L10-L25`).

---

### Fase 4: Analisi di Maturità e Studio
1. **Calcolo dell'Indice di Maturità (`/maturity`)**:
   L'indice di maturità (da 0 a 100) misura la completezza di una pagina basandosi su:
   - Copertura delle fonti citate
   - Domande risolte
   - Densità dei collegamenti `[[wikilink]]`
   - Lunghezza e consistenza del testo

   Calcola la maturità scrivendo `/maturity` nella chat o cliccando "Calcola Maturità" nel menu **🛠️ Strumenti**.

2. **Sintesi e Revisione**:
   Usa i comandi `/study-guide`, `/quiz`, `/mindmap` e `/deep-research` nella chat per verificare la tenuta concettuale delle tue argomentazioni ed identificare eventuali lacune nella bibliografia.

3. **Review Studio (QA del capitolo)**:
   Apri la **Review Studio** (`Ctrl+Alt+R`) sulla nota o sul capitolo e usa la scheda **Verifica** per controllare il quality gate (link, frontmatter, tag, fonti) e registrare la revisione umana; la scheda **Critica** (`Ctrl+Alt+C`) evidenzia contraddizioni e citazioni mancanti; la scheda **Confronta versioni** (`Ctrl+Alt+F`) mostra il diff rispetto allo snapshot precedente. Solo le note verificate e mature dovrebbero entrare nel PDF finale.

---

### Fase 5: Compilazione e Generazione del PDF Stampabile
Quando la Knowledge Base ha raggiunto una soglia adeguata di maturità:

1. **Aggregazione del testo unificato della tesi**:
   Filtra e unisci i capitoli inviando nella chat il comando:
   ```text
   /thesis-chapter
   ```

2. **Generazione del PDF Finale dall'Interfaccia**:
   Apri il menu **🛠️ Strumenti** nella barra superiore, scegli lo script **Export Thesis to PDF** e clicca **▶ Run Tool**. Il sistema genererà automaticamente il documento `thesis_final.pdf` formattato per la tesi di laurea, pronto per il download e la stampa.

---

## 4. Schema Metadata e Frontmatter OKF v0.2 per Tesi

Ogni nota della tesi contiene un'intestazione strutturata conforme allo standard OKF v0.2 (gestita automaticamente dal sistema):

```yaml
---
type: Concept                            # Concept | Paper | Book | StudyGuide | Process
title: "Confronto Graeber vs Cristianini su intelligenza e lavoro"
description: "Analisi comparativa tra la sociologia del lavoro di Graeber e le reti neurali di Cristianini"
status: stable                           # draft | review | stable
maturita: 85                             # Indice di maturità calcolato (0-100)
copertura_fonti: 3
domande_risolte: 2
generated:
  by: wiki-forge-agent/v2.9
  at: 2026-09-16T10:00:00Z
verified:
  - by: human:studente
    at: 2026-09-16T11:00:00Z
sources:
  - id: graeber-bullshit-jobs
    resource: raw/graeber-bullshit-jobs_COMPILED.md
    title: "Bullshit Jobs"
  - id: cristianini-machina-sapiens
    resource: raw/cristianini-machina-sapiens_COMPILED.md
    title: "Machina Sapiens"
---
```

---

## 5. Difendere la Tesi in Commissione (Sapienza — HR)

In sede di laurea occorre elevare la discussione tecnica a riflessione strategica sulle Risorse Umane. Tre sono i pilastri argomentativi.

### A. Dal "Prompt Engineering" al "Knowledge Engineering"
> "L'uso standard dell'AI nelle HR oggi si limita al *Prompt Engineering*: fare domande a un chatbot. Io ho adottato il paradigma dell'*LLM Wiki* per trasformare l'AI in un **Knowledge Engineer**. Non ho usato l'AI solo per *rispondere* alle mie domande, ma per *costruire* l'infrastruttura che contiene le risposte. Questo simula come un dipartimento HR moderno dovrebbe gestire il Knowledge Management: non con chatbot effimeri, ma con Knowledge Graph strutturati e validati."

### B. L'analogia Ontologia HR ↔ SHACL e Competency Framework
> "Wiki-Forge utilizza standard del W3C come SHACL per validare la *forma* della conoscenza. Ho applicato lo stesso rigore tecnico alla letteratura HR. Le *Competency Questions* dell'ingegneria ontologica riflettono esattamente la struttura di un *Competency Framework* usato dagli HR Manager per verificare se un profilo copre tutti i requisiti di ruolo. La tecnologia non è solo un tool: è una metafora operativa del mio oggetto di studio."

### C. Superamento dei silos informativi (il problema del RAG)
> "Ho sperimentalmente verificato che sistemi RAG puri (come il collettore di NotebookLM) falliscono nel confronto sinottico tra autori complessi, soffrendo di allucinazioni o perdita di contesto. Adottando un approccio ibrido con *GraphRAG*, la tesi non è un documento statico, ma il dump di un **Sistema Esperto** che ha mappato le relazioni semantiche tra le teorie studiate."

---

## 6. Roadmap Operativa Consigliata

1. **Setup**: Apri la Web UI di Wiki-Forge, configura il progetto nel menu **⚙️ Config** ed inserisci la tua API Key.
2. **Importazione**: Copia i riassunti da NotebookLM ed importali tramite il pulsante **📥 1. Carica** o il menu **🛠️ Strumenti**.
3. **Compilazione**: Clicca il pulsante **⚡ 2. Compila** per elaborare i testi e collegarli nel grafo della conoscenza.
4. **Validazione HR**: Invia `/validate-cq` nella chat per assicurarti che la wiki risponda alle domande fondamentali della tesi (es. *"Quali autori supportano lo smart working come leva di retention?"*).
5. **Export**: Invia `/thesis-chapter` nella chat per assemblare i capitoli, poi apri **🛠️ Strumenti**, scegli **Export Thesis to PDF** e clicca **▶ Run Tool** per ottenere il documento finale da portare in commissione.

---

## 7. Workflow integrato NotebookLM → Wiki-Forge

Il sistema ibrido descritto nella sezione 2.3 si traduce in cinque fasi operative.

### Fase A — Normalizzazione nei notebook specialistici

Ogni ambito (per esempio Cristianini, Karpathy, HR, AI & Lavoro) resta in un
notebook separato. Invece di chiedere riassunti generici, si usa questo prompt
strutturato per ottenere una sintesi direttamente importabile:

```text
Agisci come un Knowledge Engineer accademico. Analizza tutte le fonti di questo notebook in funzione della tesi sull'impatto dell'Intelligenza Artificiale sul lavoro e sulle Risorse Umane.

Genera un unico documento Markdown strutturato con il seguente YAML frontmatter e sezioni:

---
title: "[Nome Autore/Tema] - Sintesi Strutturata"
author: "[Nome Autore o 'Tesi']"
type: "synthesis"
topics: ["AI", "HR", "Lavoro", "LLM", "Specifico"]
source_notebook: "[Nome del Notebook LM]"
status: "draft"
---

# 1. Concezione dell'Intelligenza Artificiale
# 2. Rapporto tra intelligenza umana e artificiale
# 3. Automazione, autonomia e capacità emergenti
# 4. Impatto sul lavoro: sostituzione vs trasformazione
# 5. Fiducia, controllo e responsabilità
# 6. Competenze umane: valore acquisito o perso
# 7. Conseguenze per organizzazioni e HR
# 8. Citazioni rilevanti (con riferimento alla fonte specifica)
# 9. Concetti chiave (lista di tag #)
# 10. Domande aperte per il confronto trasversale
```

### Fase B — Ingestione dalla Web UI

Copia la sintesi o salvala come `.md`, trascinala con **📥 1. Carica** (oppure
usa "Importa NotebookLM" dal menu **🛠️ Strumenti**) e clicca **⚡ 2. Compila**.

### Fase C — Costruzione del grafo

Compila con `/compile`, valida con `/ontology-check` o `/schema-lint`, poi
aggiungi nell'editor i collegamenti mancanti emersi dal confronto tra autori.

### Fase D — Interrogazione trasversale

Dal pannello **💬 3. Chiedi** usa `/consult` per confronti sinottici,
`/deep-research` per nuove sintesi e `/validate-cq` per verificare che la base
risponda alle domande fondamentali. La **Study Studio** offre gli stessi
contenuti in forma di guida, quiz, mindmap e copione audio.

### Fase E — Scrittura e revisione

Aggrega con `/thesis-chapter` o con la scheda **🎓 Tesi** della Study Studio,
poi usa la **Review Studio** (`Ctrl+Alt+R/C/D/F`) per quality gate, critica
avversariale e confronto con lo snapshot precedente. Solo le note verificate e
mature entrano nel PDF finale.

### Checklist operativa settimanale dell'operatore

- [ ] **Estrazione**: ho generato la sintesi strutturata con frontmatter dai nuovi materiali?
- [ ] **Ingestione**: ho caricato i file e cliccato **⚡ 2. Compila**?
- [ ] **Collegamento**: ho controllato la vista **🕸️ Graph** per i nuovi concetti?
- [ ] **Interrogazione**: ho lanciato almeno una domanda trasversale con `/consult` o `/deep-research`?
- [ ] **Maturità**: ho usato `/maturity` per individuare gli stub da approfondire?
- [ ] **Review Studio**: ho registrato le verifiche umane e confrontato gli snapshot?
- [ ] **Study Studio**: ho generato guida, quiz o mindmap e promosso le note mature?

Regole guiding: non fondere le fonti primarie (carica solo sintesi strutturate),
trattare il frontmatter come legge, pensare per unità cognitive atomiche e
mantenere la tracciabilità di ogni affermazione forte con `/trace`.

---

## 7b. Bibliografia, citazioni CSL e Obsidian (Fase 99/99b)

### Bibliografia

- Importa riferimenti con **Import Bibliography** (`scripts/import_bibliography.py`):
  formati `bibtex`, `csl-json`, `zotero`, o `auto`.
  - BibTeX (`.bib`)
  - CSL-JSON (Zotero *Better CSL JSON* / CSL JSON)
  - **Zotero JSON** (export API/Zotero, `items[].data`, creatori `firstName/lastName/name`,
    `itemType`, `citation-key`/`key`, `date`, `DOI`, `publicationTitle`, `bookTitle`, `proceedingsTitle`, …)
- Output: nota `wiki/bibliography.md` con `cite_keys`, frontmatter `bibliography: true`,
  più opzionale sidecar CSL-JSON (`--bibliography-json`) per Pandoc.
- Ogni voce riceve un `cite_key` stabile; se manca `id`, viene generato `autoreYYYYtitolo`.

### Citazioni `[@chiave]`

Usa la sintassi Pandoc nel testo del capitolo o della sintesi:

```markdown
Come sostiene Doe [@doe2024].
Cfr. [@doe2024; @roe2020, p. 42].
[@doe2024, pp. 3-5]
```

**Compile Thesis Draft** (`scripts/generate_thesis.py`, `/thesis-chapter`) con `--bibliography`:

- `--citations resolve` (default): `[@doe2024]` → `(Doe, 2024)` in testo **e** aggiunge `## Bibliografia`;
- `--citations keep`: lascia `[@key]` per Pandoc e genera solo il sidecar `*_bibliography.json`
  (con `--bibliography-section` aggiunge comunque la sezione renderizzata);
- `--bibliography-json`, `--no-bibliography`, `--csl`;
- `--bibliography-json` di default `<output>_bibliography.json`;
- le citazioni non risolte restano visibili e vengono segnalate su stderr.

### PDF con stile CSL

**Export Thesis to PDF** (`scripts/export_thesis_pdf.py`):

- senza citazioni in `[@key]` converte il Markdown (già con bibliografia resa) senza citeproc;
- con `[@key]` + sidecar CSL-JSON attiva Pandoc `--citeproc`
  (`--bibliography`, `--csl`, `--template`, `--citeproc/--no-citeproc`);
- stile di default `templates/print/csl/apa.csl` (autore-data APA-like, senza dipendenze);
- template `templates/print/thesis.latex` con ambiente `CSLReferences`;
- `templates/print/thesis.typst` per `pdf-engine=typst`.
- Output `output/thesis_final.pdf`; snapshot `.md` + smoke `%PDF-` nei test.

### Export DOCX

**Export Thesis to DOCX** (`scripts/export_docx.py`, nuovo in 99b):

```bash
python3 scripts/export_docx.py   --input output/thesis_compiled.md   --output output/thesis_final.docx   --bibliography output/thesis_compiled_bibliography.json   --csl templates/print/csl/apa.csl
```

- Pandoc DOCX, `--reference-doc` opzionale, `--csl`, `--bibliography`, `--citeproc`;
- valida che il file sia un Office ZIP (`PK`) con `word/document.xml`;
- stessa logica di bibliografia della tesi PDF.

### Export sito statico + Obsidian

**Export Static Site** (`scripts/export_static_site.py`) esporta **solo note `status: stable`**,
senza `raw/`, in `output/static-site/`:

- copia **byte-identica** del Markdown (frontmatter e wikilink invariati);
- `search-index.json`, `graph.json`, `index.html`, `assets/` (ricerca + grafo locali, nessun server);
- pagine HTML per nota; wikilink Obsidian: `[[nota]]`, `[[nota|alias]]`, `[[nota#sezione]]`,
  `[[nota#^blocco]]`, `[[cartella/nota]]`, risoluzione per percorso/basename/titolo/slug;
- **Compatibilità Obsidian testata** (`tests/python/test_obsidian_vault.py`): nessuna perdita
  di frontmatter (scalari, liste, mappe annidate, date) né di wikilink.


## 8. Risultato Finale: Doppia Fruibilità

Grazie a questo approccio, il tesista ottiene simultaneamente:
1. **Il Libro / PDF della Tesi**: Un elaborato strutturato, formalmente ineccepibile, formattato secondo i canoni accademici e pronto per la stampa.
2. **Il Secondo Cervello Digitale (Wiki)**: Un patrimonio di conoscenza permanente, navigabile a vita nell'interfaccia visiva, che costituisce la base per futuri articoli scientifici, dottorati o progetti professionali.
