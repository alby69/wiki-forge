#!/usr/bin/env node
import { appendFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { REPO_ROOT } from './lib/commandManifest.mjs';
import {
  COMMAND_GAPS,
  COMMAND_MANIFEST,
} from '../src/shared/api/generated/commandManifest.generated.ts';
import { evaluateCitations } from '../src/shared/domain/citations.ts';
import { validateWithSchema } from '../src/backend/server/api/validation.ts';
import { AgentServer } from '../src/backend/server/agentServer.ts';

const argv = process.argv.slice(2);
const WRITE = argv.includes('--write') || argv.includes('--history');
const HISTORY = argv.includes('--history');
const DEGRADE_TOOLS = argv.includes('--degrade-tools');
const DEGRADE_ANSWERS = argv.includes('--degrade-answers');
const RATCHET = 0.03;

function argValue(name) {
  const index = argv.indexOf(name);
  return index >= 0 && index + 1 < argv.length ? argv[index + 1] : undefined;
}

const OUT_DIR = path.resolve(REPO_ROOT, argValue('--out-dir') ?? path.join('.wiki-forge', 'health', 'eval'));
const GENERATED_AT = argValue('--date') ?? process.env.SOURCE_DATE_EPOCH ?? 'deterministic';

const ANSWERS_FILE = path.join(REPO_ROOT, 'tests', 'eval', 'answers.jsonl');
const TOOLS_FILE = path.join(REPO_ROOT, 'tests', 'eval', 'tools.jsonl');
const GOLD_FILE = path.join(REPO_ROOT, 'tests', 'eval', 'gold.jsonl');
const CORPUS_FILE = path.join(REPO_ROOT, 'tests', 'eval', 'corpus.json');
const RETRIEVAL_FILE = path.join(REPO_ROOT, '.wiki-forge', 'health', 'eval', 'latest.json');
const HISTORY_FILE = path.join(OUT_DIR, 'history.jsonl');

async function readJsonl(file) {
  const raw = await readFile(file, 'utf8');
  return raw
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => JSON.parse(line));
}

function ratio(value, total) {
  return total === 0 ? 1 : Math.round((value / total) * 10000) / 10000;
}

function getPath(value, dotted) {
  return dotted.split('.').reduce((current, key) => {
    if (current && typeof current === 'object' && key in current) return current[key];
    return undefined;
  }, value);
}

async function readHistory() {
  let raw;
  try {
    raw = await readFile(HISTORY_FILE, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  return raw
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => JSON.parse(line));
}

async function evaluateAnswers(corpusById) {
  const rows = await readJsonl(ANSWERS_FILE);
  let claims = 0;
  let faithful = 0;
  let anchors = 0;
  let verified = 0;
  let abstentions = 0;
  let correctAbstentions = 0;

  for (const [index, row] of rows.entries()) {
    const sources = Array.isArray(row.sources) ? row.sources.map(source => ({ ...source })) : [];
    if (row.abstain) {
      abstentions += 1;
      if (sources.length === 0) correctAbstentions += 1;
      continue;
    }
    const degraded = DEGRADE_ANSWERS && index < 3;
    if (degraded && sources.length > 0) sources[0].id = 'unknown-eval-source';
    const primary = sources[0];
    const body = `${row.claim} [^src:${primary.id}#L1]`;
    claims += 1;
    const goldIds = new Set((row.gold ?? []).map(id => String(id)));
    if (goldIds.has(primary.id)) faithful += 1;
    const report = evaluateCitations(body, sources, sourceId => {
      const note = corpusById.get(sourceId);
      if (!note) return null;
      return { exists: true, lineCount: Math.max(1, String(note.content ?? '').split('\n').length) };
    });
    anchors += report.anchors;
    if (report.ok && goldIds.has(primary.id)) verified += report.anchors;
  }

  return {
    answer_count: rows.length,
    claim_count: claims,
    anchor_count: anchors,
    faithfulness: ratio(faithful, claims),
    verified_citations: ratio(verified, anchors),
    abstention: ratio(correctAbstentions, abstentions),
  };
}

async function evaluateTools(judgeClient) {
  const requests = await readJsonl(TOOLS_FILE);
  const tools = new Map(COMMAND_MANIFEST.mcpTools.map(tool => [tool.name, tool]));
  const tempRoot = await mkdtemp(path.join(tmpdir(), 'wiki-forge-eval-'));
  let busCommands = new Set();
  try {
    const server = new AgentServer(tempRoot, judgeClient);
    busCommands = new Set(server.getBus().commands());
  } finally {
    await rm(tempRoot, { recursive: true, force: true });
  }

  let correct = 0;
  for (const [index, request] of requests.entries()) {
    const tool = tools.get(request.name);
    const validation = tool ? validateWithSchema(tool.inputSchema, request.request) : { valid: false };
    const ok = Boolean(
      tool
      && tool.profiles.includes('core')
      && !tool.mutating
      && tool.operationId === request.operationId
      && busCommands.has(request.operationId)
      && validation.valid,
    ) && !(DEGRADE_TOOLS && index < 6);
    if (ok) correct += 1;
  }

  return {
    request_count: requests.length,
    correct,
    core_tool_accuracy: ratio(correct, requests.length),
  };
}

async function evaluateRetrieval() {
  let report;
  try {
    report = JSON.parse(await readFile(RETRIEVAL_FILE, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') report = {};
    else throw error;
  }
  const metrics = report.metrics && typeof report.metrics === 'object' ? report.metrics : {};
  const hybrid = metrics.hybrid && typeof metrics.hybrid === 'object' ? metrics.hybrid : metrics;
  return {
    available: Boolean(report.question_count),
    passed: Boolean(report.passed),
    question_count: Number(report.question_count ?? 0),
    recall_at_5: Number(hybrid['recall@5'] ?? 0),
    mrr: Number(hybrid.mrr ?? 0),
    citation_precision: Number(hybrid.citation_precision ?? 0),
    correct_abstention_rate: Number(hybrid.correct_abstention_rate ?? 0),
  };
}

const corpus = JSON.parse(await readFile(CORPUS_FILE, 'utf8'));
const corpusById = new Map(corpus.map(note => [note.id, note]));
await readJsonl(GOLD_FILE);

const summaries = {};
const judgeClient = {
  complete: async params => {
    const verdict = process.env.WIKI_FORGE_EVAL_JUDGE === 'wrong' ? 'fail' : 'pass';
    const summary = typeof params.userMessage === 'string' ? params.userMessage.slice(0, 200) : '';
    return JSON.stringify({ verdict, rationale: `advisory:${verdict}`, summary });
  },
};
const judgeText = await judgeClient.complete({
  systemPrompt: 'You are an advisory evaluator. Never change deterministic gates.',
  userMessage: JSON.stringify({ suites: ['answers', 'tools', 'retrieval'] }),
});
const judgeMatch = /"verdict"\s*:\s*"(pass|fail)"/.exec(judgeText);

summaries.answers = await evaluateAnswers(corpusById);
summaries.tools = await evaluateTools(judgeClient);
summaries.retrieval = await evaluateRetrieval();

const gates = {
  answers: {
    faithfulness: 0.9,
    verified_citations: 0.9,
    abstention: 0.9,
  },
  tools: {
    core_tool_accuracy: 0.9,
  },
  retrieval: {
    passed: true,
  },
};

const failures = [];
for (const [metric, floor] of Object.entries(gates.answers)) {
  if (summaries.answers[metric] < floor) failures.push(`answers.${metric} below ${floor}`);
}
if (summaries.tools.core_tool_accuracy < gates.tools.core_tool_accuracy) {
  failures.push(`tools.core_tool_accuracy below ${gates.tools.core_tool_accuracy}`);
}
if (!summaries.retrieval.passed) failures.push('retrieval.passed is false');

const tracked = [
  ['answers.faithfulness', summaries.answers.faithfulness],
  ['answers.verified_citations', summaries.answers.verified_citations],
  ['answers.abstention', summaries.answers.abstention],
  ['tools.core_tool_accuracy', summaries.tools.core_tool_accuracy],
  ['retrieval.recall_at_5', summaries.retrieval.recall_at_5],
];
if (HISTORY) {
  const previous = await readHistory();
  for (const [metric, current] of tracked) {
    const best = previous.reduce((max, row) => {
      const value = getPath(row, `suites.${metric}`);
      return typeof value === 'number' ? Math.max(max, value) : max;
    }, current);
    if (current < best - RATCHET + 1e-9) {
      failures.push(`ratchet ${metric} dropped from ${best} to ${current}`);
    }
  }
}
if (COMMAND_GAPS.length > 0) failures.push(`command manifest gaps: ${COMMAND_GAPS.length}`);

const report = {
  generated_at: GENERATED_AT,
  suites: summaries,
  judge: {
    advisory: true,
    affectsGate: false,
    verdict: judgeMatch ? judgeMatch[1] : 'unknown',
  },
  gates,
  ratchet: RATCHET,
  failures,
  passed: failures.length === 0,
};

if (WRITE) {
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(path.join(OUT_DIR, 'e2e-latest.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  await writeFile(path.join(OUT_DIR, 'answers.json'), `${JSON.stringify(summaries.answers, null, 2)}\n`, 'utf8');
  await writeFile(path.join(OUT_DIR, 'tools.json'), `${JSON.stringify(summaries.tools, null, 2)}\n`, 'utf8');
}
if (HISTORY) {
  await mkdir(OUT_DIR, { recursive: true });
  await appendFile(HISTORY_FILE, `${JSON.stringify(report)}\n`, 'utf8');
}

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
if (!report.passed) process.exitCode = 1;
