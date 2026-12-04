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

The 1k/10k/50k table is the Phase 102b baseline **before** the indexed link resolver. The 50k numbers are advisory and take several minutes; do not run 50k in CI.

## Indexed link resolver (Phase 102 follow-up)

`src/shared/domain/linkIndex.ts` builds one lookup table per vault (id, folder/id, title and path suffix), preserving the precedence of the old linear `resolveLinkTarget`. Backlinks, the graph DTO and `/audit` now resolve each link in O(1). Re-running the 10k benchmark after the change on the same host:

| Metric | 10k (pre-index) | 10k (indexed) |
|---|---:|---:|
| startup | 491 | 425 |
| indexing | 19512 | 2374 |
| search p95 | 115 | 101 |
| WikiGraphDto | 11158 | 118 |
| SSE fan-out (10 clients) p95 | 0.19 | 0.19 |
| audit | 11139 | 104 |
| reindex | 17611 | 2633 |

`tests/backlinkIndex.test.ts` checks resolver equivalence and a 2,000-note synthetic vault. The 50k advisory run has not been repeated after the index; its row above predates it.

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

## Frontend render budget

The UI does not materialise an unbounded number of DOM nodes or canvas labels:

- **Note tree** (`Sidebar` + `core/utils/treePagination.ts`): every folder renders at most `TREE_CHILD_PAGE_SIZE = 200` children and shows a "Mostra altri N elementi" row that grows the window for that folder. State is per folder, so large vaults stay responsive.
- **Graph** (`GraphService` + `ForceGraphViewer`): nodes are clustered by folder above `CLUSTER_THRESHOLD = 300` when no explicit filter is active. Above `GRAPH_LABEL_CULL_NODE_COUNT = 800`, labels are drawn only for the active node until the user zooms past `GRAPH_LABEL_ZOOM_THRESHOLD = 1.25`; nodes and links are never dropped.
- **Graph text alternative**: the accessible list is capped at `MAX_GRAPH_TEXT_ALTERNATIVE_NODES = 500` with an explicit remainder, and titles are indexed once instead of an O(n²) lookup per edge.
- **SSE** (`GraphEventHub`): a client with more than `MAX_CLIENT_BUFFER_BYTES = 1 MB` already buffered is skipped for that frame (it re-syncs on reconnect/next change); a broken stream is removed. Frames are never queued without bound.

`tests/treePagination.test.ts`, `tests/graphRendering.test.ts` and `tests/graphEvents.test.ts` protect these budgets.

## Known limits

- Tree/graph rendering is bounded, but the backend DTO still materialises all nodes/links in memory (`buildWikiGraph`: 10k → 10k nodes / 35k links; 50k → 50k nodes / ~175k links).
- SSE fan-out is backpressure-safe but cost still grows linearly with the number of clients; the benchmark measures 10 clients only.
- Link resolution is indexed, so backlink computation, the graph DTO and `/audit` no longer scan all notes per link. The 50k advisory table predates that change; it was not re-measured.
- `/reindex` shells out to `scripts/okf_reindex.py` and rewrites bundle indexes; cost grows with note count and is the remaining superlinear step.
- The benchmark measures the Node/TypeScript server path only; the optional FastAPI knowledge-graph service and Neo4j are not exercised.
- 10k is the recommended CI size; measured 10k indexing+audit+reindex ≈ 40s combined.
