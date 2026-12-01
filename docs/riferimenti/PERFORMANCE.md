# Performance — wiki-forge benchmark (phase 102b)

## Method

`scripts/gen_bench_vault.py` generates deterministic vaults (seed 42). `scripts/bench.mjs` (plain Node, tsx for TS imports) measures:

- startup: dynamic import of `agentServer` + `AgentServer` construction
- indexing: `AgentServer.readAllWikiNotes` (includes `computeBacklinks`)
- search: `searchNotes` p95 over N iterations
- WikiGraphDto: `buildWikiGraph`
- SSE fan-out: `GraphEventHub.publish` to N=10 mock clients, p95
- `/audit`: `executeAuditWorkflow`
- `/reindex`: `executeReindexWorkflow`

Results are printed as JSON on stdout and written to `.wiki-forge/health/bench/latest.json`.

## Measured results (ms)

| Metric | 1k notes | 10k notes | 50k notes (advisory) |
|---|---:|---:|---:|
| startup | 435 | 491 | 517 |
| indexing | 364 | 19512 | 817197 |
| search p95 | 12 | 115 | 343 |
| WikiGraphDto | 68 | 11158 | 671266 |
| SSE fan-out (10 clients) p95 | 0.17 | 0.19 | 0.19 |
| audit | 60 | 11139 | 712589 |
| reindex | 533 | 17611 | 757627 |

50k numbers are advisory: indexing, graph generation, audit and reindex take several minutes because the current implementation is O(n²) in the number of notes (backlink resolution and audit link resolution). Do not run 50k in CI.

## p95 thresholds (regression protection)

| Metric | 1k | 10k | 50k |
|---|---:|---:|---:|
| startupMs | 1000 | 1000 | 1000 |
| indexingMs | 1000 | 20000 | 900000 |
| searchP95Ms | 50 | 200 | 500 |
| graphDtoMs | 200 | 15000 | 750000 |
| sseFanoutMs | 1 | 1 | 1 |
| auditMs | 200 | 15000 | 800000 |
| reindexMs | 1000 | 25000 | 850000 |

`computeP95` (deterministic, in `scripts/bench.mjs`) computes the 95th percentile via sorted-rank. `checkThresholds` returns `{ ok, failures }` and is covered by `tests/bench.test.ts`, which rejects an artificial regression.

## Known limits

- No virtualization of the note tree or the graph view: `buildWikiGraph` materializes all nodes/links in memory (10k → 10k nodes / 35k links; 50k → 50k nodes / ~175k links).
- No backpressure on SSE: `GraphEventHub.publish` writes synchronously to every client; fan-out cost grows linearly with client count but was measured with 10 clients only.
- Indexing and audit are O(n²) because `computeBacklinks` and audit resolve every wikilink by scanning all notes.
- `/reindex` shells out to `scripts/okf_reindex.py` and rewrites bundle indexes; cost grows with note count.
- The benchmark measures the Node/TypeScript server path only; the optional FastAPI knowledge-graph service and Neo4j are not exercised.
- Frontend graph files were not modified by this phase.
- 10k is the recommended CI size; keep the 10k run under ~60s for indexing+audit+reindex? Measured 10k indexing+audit+reindex ≈ 40s combined.
