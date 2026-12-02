---
type: Reference
title: "Esportare: PDF, slide, RDF"
description: "Argomenti: esporta, export, pdf, slide, presentazione, rdf, json-ld, turtle, tesi, pandoc, scarica, studio, thesis, docx, bibliografia, citazioni, zotero…"
resource: docs/help/esportare.md
tags: [scope/docs, layer/generated, area/riferimenti, lang/it, help]
status: stable
generated:
  by: process:docs-to-wiki
  at: "2026-11-26T00:00:00Z"
sources:
  - id: source-docs-help-esportare-md
    resource: docs/help/esportare.md
    title: "Esportare: PDF, slide, RDF"
    author: human:alby69
---
## Da dove si esporta

- **Developer Mode → 🛠️ Tools**: gli script di esportazione con i loro parametri (i file finiscono nella cartella `output/`).
- **Chat**: comandi rapidi senza aprire Tools.

## La tesi in PDF (percorso completo)

1. **Compile Thesis Draft** (🛠️ Tools) o **Study Studio → 🎓 Tesi** / chat `/thesis-chapter` — aggrega le note mature in `output/thesis-<argomento>.md` e aggiorna la bozza corrente `output/thesis_compiled.md` (parametri: argomento, punteggio minimo di maturità, titolo).
2. **Export Thesis to PDF** (🛠️ Tools) — converte il Markdown in PDF con **Pandoc** (motore `xelatex` di default; supportati anche `pdflatex`, `wkhtmltopdf`, `weasyprint`; opzione senza indice dei contenuti).

> Prerequisito: Pandoc (+ un motore PDF) installati sulla macchina. Se mancano, lo script riporta l'errore nella **console di Tools**.

## Bibliografia, citazioni CSL e Zotero

- **Import Bibliography** (🛠️ Tools) — `scripts/import_bibliography.py`: importa **BibTeX**, **CSL-JSON** o **Zotero JSON** (formato `auto`, `bibtex`, `csl-json`, `zotero`); scrive una nota `wiki/bibliography.md` e opzionale sidecar CSL-JSON (`--bibliography-json`).
- **Citazioni `[@chiave]`**: in **Compile Thesis Draft** indica `--bibliography`, scegli `--citations resolve` (default → `(Autore, Anno)` + `## Bibliografia`) o `keep` (lascia `[@key]` per citeproc; `--bibliography-section` forza la sezione; `--no-bibliography` la omette); stile `--csl templates/print/csl/apa.csl`.
- **CSL**: `templates/print/csl/apa.csl`; PDF/DOCX usano Pandoc citeproc quando il Markdown mantiene `[@key]` e il sidecar CSL-JSON è presente.

## Export DOCX

- **Export Thesis to DOCX** (🛠️ Tools) — `scripts/export_docx.py`: **Pandoc** DOCX dal Markdown compilato; supporta `--reference-doc`, `--csl`, `--bibliography`, `--citeproc/--no-citeproc`, `--title`, `--author`, `--no-toc`; output `output/thesis_final.docx`.
- Prerequisito: Pandoc installato (niente pacchetto `python-docx`).

## Sito statico e compatibilità Obsidian

- **Export Static Site** (🛠️ Tools) — `scripts/export_static_site.py`: esporta **solo note `status: stable`**, esclude `raw/`, in `output/static-site/`.
- **Ricerca locale** `search-index.json` e **grafo** `graph.json` + `index.html`/`assets/` senza server; pagine HTML per nota.
- **Obsidian**: copia Markdown **byte-identica**; frontmatter e wikilink (`[[nota]]`, `[[nota|alias]]`, `[[nota#sezione]]`, `[[nota#^blocco]]`, `[[cartella/nota]]`) preservati; compatibilità testata su vault.

## Slide

Dalla chat:

```
/slides [argomento]
```

genera una presentazione **reveal.js** (alias: `/generate-slides`).

## Esportazione semantica (RDF)

- Script **Semantic RDF Exporter (JSON-LD/TTL)** in 🛠️ Tools → crea `output/*.jsonld` e `output/*.ttl` da tutta la wiki.
- In chat: `/export-semantic` (stessa pipeline, flusso OKF v0.2).

## Esportazione generica

- Chat: `/export [formato]` — esporta la wiki nel formato indicato.
- Per un backup "da umani": la wiki **è già Markdown**: copia la cartella `wiki/` dove vuoi.

**Approfondisci:** `docs/guida/THESIS_GUIDE.md` (dalla tesi al PDF), `docs/guida/TUTORIAL.md` §6 (export), `docs/standard/OKF_SPEC.md` §interoperabilità (JSON-LD/Turtle).
