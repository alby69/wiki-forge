---
type: Playbook
title: "Perché Wiki-Forge: verificabilità, non comodità"
description: "Wiki-Forge non è \"un miglior Obsidian\" né un sostituto di NotebookLM. È il"
resource: docs/guida/VERIFICABILITA.md
tags: [scope/docs, layer/generated, area/guida, lang/it]
status: stable
generated:
  by: process:docs-to-wiki
  at: "2026-11-26T00:00:00Z"
sources:
  - id: source-docs-guida-verificabilita-md
    resource: docs/guida/VERIFICABILITA.md
    title: "Perché Wiki-Forge: verificabilità, non comodità"
    author: human:alby69
---
# Perché Wiki-Forge: verificabilità, non comodità

Wiki-Forge non è "un miglior Obsidian" né un sostituto di NotebookLM. È il
**ponte tra l'esplorazione probabilistica e la conoscenza verificabile**:
trasforma bozze, chat e documenti grezzi in affermazioni ancorate alla fonte,
rivedibili e controllabili nel tempo.

Se il tuo obiettivo è prendere appunti rapidamente con l'IA, strumenti come
NotebookLM + Obsidian sono più immediati. Se invece devi poter *dimostrare da
dove arriva ogni affermazione* — tesi, normative del lavoro, procedure aziendali,
compliance — la comodità non basta: serve un gate di verifica.

## A chi serve

| Profilo | Cosa deve garantire |
|---|---|
| Studente di tesi / ricercatore | Ogni citazione del capitolo corrisponde a un passo letterale del PDF in `raw/` |
| Compliance officer / HR | Ogni procedura è ancorata all'ultimo CCNL o decreto, e segnala fonti obsolete |
| Knowledge engineer | Provenienza, maturità L1–L4, SHACL, export PROV-O e audit delle decisioni |

## Il ponte, non il sostituto

1. **Fase 1 — Esplorazione (strumenti liberi):** NotebookLM, Gemini Notebook
   (integrazione opzionale e draft-only, vedi [Gemini Notebook](gemini-notebook.md)),
   brainstorming o chat per capire il materiale e produrre bozze grezze.
2. **Fase 2 — Cristallizzazione (Wiki-Forge):** importi il materiale, compili le
   note in OKF v0.2, il codice calcola le ancore, la revisione umana promuove le
   note a `stable`, `wf check` verifica il risultato. Il valore aggiunto è
   rendere **verificabile** ciò che era probabilistico.

Questa è la stessa logica descritta più nel dettaglio nel
[workflow ibrido a due stadi](thesis-guide.md) per la tesi magistrale.

## Il delta verificabile

| Garanzia | Come è implementata | Perché conta |
|---|---|---|
| **Ancoraggio deterministico** | `[^src:ID#Lx-Ly]` calcolato dal codice sulla citazione letterale; una citazione inventata blocca `stable` (`unsupported-claim`) | L'LLM non decide cosa sia una prova |
| **Drift delle fonti** | Se cambia un file in `raw/`, le note collegate passano a `needs_review` e il gate `stable` si riapre | Una fonte aggiornata non lascia affermazioni stale silenziose |
| **Contenuto non fidato e air-gap** | `trust: untrusted`, detector injection, redazione segreti, allowlist egress, sandbox bubblewrap, profilo `airgapped` verificato in CI | Dati sensibili e documenti ostili non esfiltrano né comandano l'agente |
| **Provenienza e maturità** | L1–L4, SHACL, export PROV-O, valutazione onesta delle risposte, `wf check` read-only | La knowledge base è un grafo validato, non una scatola di testo |

## Il flusso in tre passi (percorso predefinito)

L'unico percorso che un nuovo utente deve conoscere è quello della
[Guida operativa](guida-operativa.md) e del README del repository:

1. **Aggiungi fonte** — metti un documento in `raw/` e lancia `/compile` (o
   **⚡ Compila** in Focus Mode). Il grezzo resta intatto finché le note prodotte
   non sono verificate su disco.
2. **Rivedi le affermazioni** — in **Review Studio** apri il passo sorgente con
   un clic sull'ancora `[^src:ID#Lx-Ly]` e promuovi a `stable` solo ciò che è
   supportato.
3. **Controlla** — `npm run wf:check -- <cartella>` (oppure `wf check <cartella>`)
   verifica in sola lettura ancore, fonti cambiate, conflitti e affermazioni senza
   prova, senza server, Docker, LLM o migrazione.

Tutta la complessità architetturale (bus, DAG delle procedure, L1–L4, SHACL,
ontologie, profili MCP) resta disponibile in **Modalità Sviluppo / Knowledge
Engineering**, ma non è richiesta per la prima affermazione verificata. Vedi
[Superficie funzionale](../architettura/surface.md) e
[Knowledge Engineering](../processi/knowledge-engineering.md).

## Due casi d'uso verticali

### Tesi di laurea

Dalla bibliografia Zotero/BibTeX ai capitoli: importi PDF e bibliografia,
compili le note con ancore alle righe dei PDF in `raw/`, risolvi `[@chiave]`,
controlli con `/verify-citations` e `wf check`, ed esporti il PDF finale.
Percorso completo: [Tesi magistrale](thesis-guide.md).

### Compliance HR e procedure aziendali

Parti da un pack strutturato (per esempio `compliance-iso` oppure
`gdpr-registro-trattamenti`, installabili con `wf pack install`) e ancora ogni
procedura al CCNL o al decreto caricato in `raw/`: quando la fonte cambia, il
drift segnala subito le note da rivedere. Vedi la
[Guida operativa](guida-operativa.md) e la
[superficie opzionale dei pack](../architettura/surface.md).

> I pack forniscono **struttura e verificabilità, non consulenza legale o
> sanitaria**: il contenuto resta sotto responsabilità umana.
