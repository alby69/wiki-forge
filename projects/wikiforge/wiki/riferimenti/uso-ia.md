---
type: Reference
title: "Uso IA e tracing operativo"
description: "Wiki-Forge propaga un contesto W3C traceparent dalla UI fino a HTTP, bus,"
resource: docs/operations/USO_IA.md
tags: [scope/docs, layer/generated, area/riferimenti, lang/it]
status: stable
generated:
  by: process:docs-to-wiki
  at: "2026-11-26T00:00:00Z"
sources:
  - id: source-docs-operations-uso-ia-md
    resource: docs/operations/USO_IA.md
    title: "Uso IA e tracing operativo"
    author: human:alby69
---
# Uso IA e tracing operativo

Wiki-Forge propaga un contesto W3C `traceparent` dalla UI fino a HTTP, bus,
Python e chiamate LLM. Il contesto è disponibile anche quando non è configurato
un esportatore OpenTelemetry: in quel caso gli span restano nel buffer locale e
sono consultabili dal pannello **Uso IA** o dall'endpoint read-only.

## Flusso del trace

1. Il client condiviso genera un `traceparent` `00-<32 hex>-<16 hex>-01` per ogni
   richiesta, salvo header già fornito dal chiamante.
2. Il gateway valida l'header, crea lo span `wikiforge.http.request` e restituisce
   il `traceparent` aggiornato nella risposta.
3. Il `MessageBus` crea `wikiforge.bus.command` con comando, correlation id,
   progetto e principal.
4. I tool Python creano `wikiforge.python.tool`; Deep Research crea gli span
   `plan`, `retrieve`, `synthesize` e `persist`.
5. Le chiamate LLM creano `wikiforge.llm.complete` o
   `wikiforge.llm.complete_stream` con provider, modello, comando, token, latenza
   ed esito.

Per esportare verso un collector OTLP impostare `OTEL_EXPORTER_OTLP_ENDPOINT`
oppure `WIKIFORGE_OTEL_ENABLED=1` con l'SDK OpenTelemetry precaricato. Con
`WIKIFORGE_OTEL_DISABLED=1` il tracing resta sempre locale.

## Pannello Uso IA

Il pulsante **📊 Uso IA** nella toolbar del pannello script apre una vista
read-only con token del giorno, chiamate, token totali, errori e gli span
recenti. I dati arrivano da `GET /api/observability/usage`, protetto dalla
capability `Reader`.

```bash
curl -H 'X-Project-Id: default' \
  'http://localhost:3001/api/observability/usage?limit=50'
```

Il parametro opzionale `traceId` filtra gli span di una singola richiesta.

## Log e privacy

I log sono JSON strutturati con `correlationId`, componente, livello e messaggio.
Il wrapper LLM registra solo metadati operativi: provider, modello, comando,
token, latenza ed esito. Prompt, risposte e contenuti delle note non vengono mai
scritti nei log `info`, `warn` o `error`, né negli attributi degli span.

## Dashboard Grafana

Il file [`grafana-uso-ia.json`](grafana-uso-ia.json) è un dashboard importabile
che mostra richieste per esito, latenza p95, token LLM nel tempo, errori LLM e
span più lenti. Selezionare il datasource Tempo o Jaeger che riceve gli span
OTLP e, per i contatori LLM, il datasource Prometheus collegato alle metriche
esportate dal collector.

Importazione:

1. In Grafana aprire **Dashboards → Import**.
2. Caricare `grafana-uso-ia.json`.
3. Scegliere i datasource `tracing` e `metrics` quando richiesto.
