#!/usr/bin/env node
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as http from 'node:http';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';

const __filename = fileURLToPath(import.meta.url);
const REPO_ROOT = path.resolve(path.dirname(__filename), '..');

export function computeP95(values) {
  if (!Array.isArray(values) || values.length === 0) return 0;
  const sorted = [...values].map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  if (sorted.length === 0) return 0;
  const rank = Math.ceil(0.95 * sorted.length);
  const idx = Math.min(sorted.length, Math.max(1, rank)) - 1;
  return sorted[idx];
}

export const DEFAULT_THRESHOLDS = {
  1000: { startupMs: 1000, indexingMs: 1000, searchP95Ms: 50, graphDtoMs: 200, sseFanoutMs: 1, auditMs: 200, reindexMs: 1000 },
  10000: { startupMs: 1000, indexingMs: 25000, searchP95Ms: 200, graphDtoMs: 15000, sseFanoutMs: 1, auditMs: 15000, reindexMs: 25000 },
  50000: { startupMs: 1000, indexingMs: 900000, searchP95Ms: 500, graphDtoMs: 750000, sseFanoutMs: 1, auditMs: 800000, reindexMs: 850000 },
};

function resolveThresholds(result, thresholds) {
  if (!thresholds) return DEFAULT_THRESHOLDS[result?.count] || DEFAULT_THRESHOLDS[1000];
  // thresholds may be { 1000: {...} }
  if (thresholds[result?.count]) return thresholds[result.count];
  // thresholds may be a flat metric map
  const metricKeys = ['startupMs', 'indexingMs', 'searchP95Ms', 'graphDtoMs', 'sseFanoutMs', 'auditMs', 'reindexMs'];
  if (metricKeys.some((k) => Object.prototype.hasOwnProperty.call(thresholds, k))) return thresholds;
  // thresholds may be { thresholds: { 1000: {...} } }
  if (thresholds.thresholds) return resolveThresholds(result, thresholds.thresholds);
  return DEFAULT_THRESHOLDS[result?.count] || DEFAULT_THRESHOLDS[1000];
}

function metricValue(result, metric) {
  if (metric === 'sseFanoutMs') {
    if (typeof result.sseFanoutMs === 'number') return result.sseFanoutMs;
    if (result.sseFanout && typeof result.sseFanout.p95Ms === 'number') return result.sseFanout.p95Ms;
    if (result.sseFanout && typeof result.sseFanout.ms === 'number') return result.sseFanout.ms;
  }
  return result[metric];
}

export function checkThresholds(results, thresholds) {
  const list = Array.isArray(results)
    ? results
    : results && Array.isArray(results.results)
      ? results.results
      : results
        ? [results]
        : [];
  const failures = [];
  for (const r of list) {
    const t = resolveThresholds(r, thresholds);
    for (const [metric, limit] of Object.entries(t || {})) {
      const value = metricValue(r, metric);
      if (typeof value === 'number' && typeof limit === 'number' && value > limit) {
        failures.push(`${r.count ?? '?'} ${metric}: ${value.toFixed(2)} > ${limit}`);
      }
    }
  }
  return { ok: failures.length === 0, failures };
}

function parseArgs(argv) {
  const args = {
    counts: [1000, 10000, 50000],
    sseClients: 10,
    searchIterations: null,
    out: null,
    vaultRoot: null,
    thresholds: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--counts') args.counts = argv[++i].split(',').map(Number);
    else if (a === '--sse-clients') args.sseClients = Number(argv[++i]);
    else if (a === '--search-iterations') args.searchIterations = Number(argv[++i]);
    else if (a === '--out') args.out = argv[++i];
    else if (a === '--vault-root') args.vaultRoot = argv[++i];
    else if (a === '--thresholds') args.thresholds = JSON.parse(argv[++i]);
  }
  return args;
}

async function runForCount(count, vaultRoot, sseClients, searchIterations) {
  const tImportStart = performance.now();
  const { AgentServer } = await import(path.join(REPO_ROOT, 'src/backend/server/agentServer.ts'));
  const importMs = performance.now() - tImportStart;

  const tConstructStart = performance.now();
  const server = new AgentServer(vaultRoot);
  const constructMs = performance.now() - tConstructStart;
  const startupMs = importMs + constructMs;

  const tIndexStart = performance.now();
  const notes = await server.readAllWikiNotes('default');
  const indexingMs = performance.now() - tIndexStart;

  const iters = searchIterations || (count >= 50000 ? 5 : count >= 10000 ? 10 : 20);
  const searchSamples = [];
  for (let i = 0; i < iters; i += 1) {
    const t0 = performance.now();
    const { searchNotes } = await import(path.join(REPO_ROOT, 'src/backend/server/researchHelpers.ts'));
    searchNotes(notes, 'note', 30);
    searchSamples.push(performance.now() - t0);
  }
  const searchP95Ms = computeP95(searchSamples);

  const { buildWikiGraph } = await import(path.join(REPO_ROOT, 'src/shared/domain/wikiGraph.ts'));
  const tGraphStart = performance.now();
  const graph = buildWikiGraph(notes);
  const graphDtoMs = performance.now() - tGraphStart;

  // SSE fan-out
  const { GraphEventHub } = await import(path.join(REPO_ROOT, 'src/backend/server/graphEvents.ts'));
  const hub = new GraphEventHub();
  const mockClients = [];
  for (let i = 0; i < sseClients; i += 1) {
    const res = {
      write() { return true; },
      end() {},
    };
    hub.addClient(res, 'default');
    mockClients.push(res);
  }
  const fanoutSamples = [];
  for (let i = 0; i < 10; i += 1) {
    const t0 = performance.now();
    hub.publish({ type: 'graph:changed', event: 'graph:changed', projectId: 'default', origin: 'bench', at: new Date().toISOString() });
    fanoutSamples.push(performance.now() - t0);
  }
  const sseFanoutMs = computeP95(fanoutSamples);
  hub.close();

  const tAuditStart = performance.now();
  await server.executeAuditWorkflow(notes, 'default');
  const auditMs = performance.now() - tAuditStart;

  const tReindexStart = performance.now();
  await server.executeReindexWorkflow('default');
  const reindexMs = performance.now() - tReindexStart;

  return {
    count: notes.length,
    notes: notes.length,
    graphNodes: graph.nodes.length,
    graphLinks: graph.links.length,
    startupMs,
    startupImportMs: importMs,
    startupConstructMs: constructMs,
    indexingMs,
    searchIterations: iters,
    searchSamplesMs: searchSamples,
    searchP95Ms,
    graphDtoMs,
    sseClients,
    sseFanoutSamplesMs: fanoutSamples,
    sseFanoutMs,
    auditMs,
    reindexMs,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const counts = args.counts;
  const results = [];
  const { spawnSync } = await import('node:child_process');
  for (const count of counts) {
    const vaultRoot = args.vaultRoot || path.join(REPO_ROOT, 'output', `bench-vault-${count}`);
    if (!fs.existsSync(path.join(vaultRoot, 'wiki'))) {
      spawnSync('python3', ['scripts/gen_bench_vault.py', '--count', String(count), '--output', vaultRoot], { cwd: REPO_ROOT, stdio: 'inherit' });
    }
    const r = await runForCount(count, vaultRoot, args.sseClients, args.searchIterations);
    results.push(r);
    console.error(`count=${count} done`);
  }

  const thresholds = args.thresholds || DEFAULT_THRESHOLDS;
  const verdict = checkThresholds(results, thresholds);

  const output = {
    generatedAt: new Date().toISOString(),
    counts,
    sseClients: args.sseClients,
    results,
    thresholds,
    pass: verdict.ok,
    failures: verdict.failures,
  };

  const json = JSON.stringify(output, null, 2);
  console.log(json);

  // write latest.json
  for (const root of new Set([REPO_ROOT, args.vaultRoot].filter(Boolean))) {
    const outDir = path.join(root, '.wiki-forge', 'health', 'bench');
    fs.mkdirSync(outDir, { recursive: true });
    fs.writeFileSync(path.join(outDir, 'latest.json'), json + '\n', 'utf-8');
  }

  if (args.out) {
    fs.mkdirSync(path.dirname(path.resolve(args.out)), { recursive: true });
    fs.writeFileSync(path.resolve(args.out), json + '\n', 'utf-8');
  }

  if (!verdict.ok) {
    process.exitCode = 1;
  }
}

// Only run when executed directly
const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  main().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}
