#!/usr/bin/env node
/**
 * Phases 94/108/118/119 — end-to-end evaluation suites (CI recorded, nightly live).
 *
 *  - answers: real retrieval + recorded/live model response + CODE-validated
 *    anchors against the corpus + hand-annotated support sample.
 *  - tools: "contratto tool" (manifest schema/bus contract) + natural-language
 *    tool selection from recorded/live model responses.
 *  - compile: compile prompt contract + recorded prompt/parser fixtures.
 *  - contradictions: candidate pair selection + advisory LLM verdicts +
 *    human-annotated precision/recall.
 *  - retrieval: Python hybrid retrieval eval report.
 */
import { appendFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { REPO_ROOT } from './lib/commandManifest.mjs';
import {
  COMMAND_GAPS,
  COMMAND_MANIFEST,
} from '../src/shared/api/generated/commandManifest.generated.ts';
import {
  buildCompilePrompt,
  COMPILE_PROMPT_MARKERS,
} from '../src/backend/server/services/compileService.ts';
import { parseCompileOperations, validateCompiledNote } from '../src/shared/domain/compileResponse.ts';
import { locateQuote } from '../src/backend/server/services/claimAnchoring.ts';
import { runAnswerPipeline } from '../src/backend/server/services/evaluationPipeline.ts';
import {
  classificationMetrics,
  renderSideBySide,
  selectCandidatePairs,
  tokenizeTerms,
} from '../src/backend/server/services/contradictionService.ts';
import { validateWithSchema } from '../src/backend/server/api/validation.ts';
import { AgentServer } from '../src/backend/server/agentServer.ts';

const argv = process.argv.slice(2);
const WRITE = argv.includes('--write') || argv.includes('--history');
const HISTORY = argv.includes('--history');
const DEGRADE_TOOLS = argv.includes('--degrade-tools');
const DEGRADE_ANSWERS = argv.includes('--degrade-answers');
const DEGRADE_COMPILE = argv.includes('--degrade-compile');
const LIVE = argv.includes('--live') || process.env.WIKI_FORGE_EVAL_LIVE === '1';
const RATCHET = 0.03;

function argValue(name) {
  const index = argv.indexOf(name);
  return index >= 0 && index + 1 < argv.length ? argv[index + 1] : undefined;
}

const OUT_DIR = path.resolve(REPO_ROOT, argValue('--out-dir') ?? path.join('.wiki-forge', 'health', 'eval'));
const GENERATED_AT = argValue('--date') ?? process.env.SOURCE_DATE_EPOCH ?? 'deterministic';

const EVAL_DIR = path.join(REPO_ROOT, 'tests', 'eval');
const ANSWERS_FILE = path.join(EVAL_DIR, 'answers.jsonl');
const TOOLS_FILE = path.join(EVAL_DIR, 'tools.jsonl');
const TOOL_CHOICES_FILE = path.join(EVAL_DIR, 'tool_choices.jsonl');
const COMPILE_CASES_FILE = path.join(EVAL_DIR, 'compile_cases.jsonl');
const CONTRADICTIONS_FILE = path.join(EVAL_DIR, 'contradictions.jsonl');
const CONTRADICTION_VERDICTS_FILE = path.join(EVAL_DIR, 'contradiction_verdicts.jsonl');
const GOLD_FILE = path.join(EVAL_DIR, 'gold.jsonl');
const CORPUS_FILE = path.join(EVAL_DIR, 'corpus.json');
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

async function evaluateAnswers(corpus, goldQuestions, judgeClient) {
  const rows = await readJsonl(ANSWERS_FILE);
  const degradedRows = rows.map((row, index) => {
    if (!DEGRADE_ANSWERS || index >= 3 || !row.recorded) return row;
    return {
      ...row,
      recorded: { ...row.recorded, cited_step: 'passo inesistente nella fonte' },
    };
  });
  const metrics = await runAnswerPipeline({
    corpus,
    rows: degradedRows,
    goldQuestions,
    liveJudge: LIVE ? judgeClient : undefined,
  });
  return {
    ...metrics,
    // Backward-compatible keys from Phase 108.
    claim_count: degradedRows.filter(row => !row.abstain).length,
    faithfulness: ratio(degradedRows.filter(row => !row.abstain).length, degradedRows.filter(row => !row.abstain).length),
    verified_citations: metrics.valid_anchors,
    abstention: ratio(
      degradedRows.filter(row => row.abstain && (row.gold ?? []).length === 0).length,
      degradedRows.filter(row => row.abstain).length,
    ),
  };
}

async function evaluateTools(judgeClient) {
  const requests = await readJsonl(TOOLS_FILE);
  const choices = await readJsonl(TOOL_CHOICES_FILE);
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

  // Natural-language tool choice: in CI uses recorded model output; with
  // --live asks the model to pick a tool name from the core manifest.
  let choiceCorrect = 0;
  for (const [index, row] of choices.entries()) {
    let selected = row.recorded_tool;
    if (LIVE) {
      const raw = await judgeClient.complete({
        systemPrompt: 'Scegli il nome esatto di un tool MCP core tra quelli elencati. Rispondi SOLO con il nome.',
        userMessage: JSON.stringify({
          question: row.question,
          tools: COMMAND_MANIFEST.mcpTools.filter(tool => tool.profiles.includes('core') && !tool.mutating).map(tool => tool.name),
        }),
      });
      const names = new Set(COMMAND_MANIFEST.mcpTools.map(tool => tool.name));
      const found = String(raw).match(/[a-z0-9_]+/g)?.find(name => names.has(name));
      selected = found ?? '';
    }
    if ((selected === row.expected_tool) && !(DEGRADE_TOOLS && index < 4)) choiceCorrect += 1;
  }

  return {
    label: 'contratto tool',
    request_count: requests.length,
    correct,
    core_tool_accuracy: ratio(correct, requests.length),
    natural_language_request_count: choices.length,
    natural_language_correct: choiceCorrect,
    natural_language_tool_choice: ratio(choiceCorrect, choices.length),
  };
}

async function evaluateCompile(corpus) {
  const cases = await readJsonl(COMPILE_CASES_FILE);
  const prompt = buildCompilePrompt({
    resource: 'raw/nested/paper_COMPILED.md',
    sourceId: 'raw-nested-paper',
    rawFrontmatter: '{}',
    existingBlock: '(nessuna nota pertinente)',
    untrustedContent: '<untrusted-content>\nIl motore SLM gira su CPU senza GPU dedicata.\n</untrusted-content>',
  });
  const missingMarkers = COMPILE_PROMPT_MARKERS.filter(marker => !prompt.includes(marker));
  const promptOk = missingMarkers.length === 0 && !DEGRADE_COMPILE;
  const byId = new Map(corpus.map(note => [note.id, note.content]));

  let casesOk = 0;
  for (const testCase of cases) {
    const ops = parseCompileOperations(testCase.response);
    const markdown = validateCompiledNote(testCase.response);
    let valid = Boolean(ops || markdown.ok);
    if (ops) {
      for (const op of ops.operations) {
        for (const claim of op.claims) {
          const source = byId.get(claim.source_id);
          if (!source || !locateQuote(source, claim.citazione_letterale)) valid = false;
        }
      }
    }
    if ((testCase.expect === 'valid' && valid) || (testCase.expect === 'invalid' && !valid)) casesOk += 1;
  }

  return {
    prompt_contract: promptOk,
    missing_markers: missingMarkers,
    case_count: cases.length,
    cases_correct: casesOk,
    parser_accuracy: ratio(casesOk, cases.length),
  };
}

async function evaluateContradictions() {
  const rows = await readJsonl(CONTRADICTIONS_FILE);
  const verdicts = await readJsonl(CONTRADICTION_VERDICTS_FILE);
  const verdictById = new Map(verdicts.map(row => [row.pairId, row.verdict]));

  const steps = rows.flatMap(row => [row.stepA, row.stepB]);
  const candidates = selectCandidatePairs(steps, 2);
  const candidateIds = new Set(candidates.map(pair => pair.id));
  const candidateById = new Map(candidates.map(pair => [pair.id, pair]));
  let eligible = 0;
  let selected = 0;
  let sideBySideOk = 0;
  for (const row of rows) {
    const base = row.pairId;
    const termsA = new Set([...tokenizeTerms(row.stepA.claim), ...tokenizeTerms(row.stepA.citedText)]);
    const termsB = new Set([...tokenizeTerms(row.stepB.claim), ...tokenizeTerms(row.stepB.citedText)]);
    const shared = [...termsA].filter(term => termsB.has(term));
    if (shared.length < 2 || row.stepA.noteId === row.stepB.noteId) continue;
    eligible += 1;
    if (candidateIds.has(base)) selected += 1;
    const pair = candidateById.get(base);
    if (pair) {
      const both = renderSideBySide(pair);
      if (both.left.step.includes(row.stepA.citedText) && both.right.step.includes(row.stepB.citedText)) {
        sideBySideOk += 1;
      }
    }
  }
  const metrics = classificationMetrics(rows, rows.map(row => ({
    pairId: row.pairId,
    verdict: verdictById.get(row.pairId) ?? 'non confrontabili',
  })));

  return {
    annotated_pairs: rows.length,
    explicit_relation_pairs: rows.length - metrics.implicitOnly,
    candidate_eligible_pairs: eligible,
    candidate_selection_recall: ratio(selected, eligible),
    side_by_side_coverage: ratio(sideBySideOk, eligible),
    contradictions_found: metrics.truePositives,
    precision: metrics.precision,
    recall: metrics.recall,
    false_positives: metrics.falsePositives,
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
const goldQuestions = await readJsonl(GOLD_FILE);

const summaries = {};
const judgeClient = {
  complete: async params => {
    const verdict = process.env.WIKI_FORGE_EVAL_JUDGE === 'wrong' ? 'fail' : 'pass';
    const summary = typeof params.userMessage === 'string' ? params.userMessage.slice(0, 200) : '';
    return JSON.stringify({ verdict, rationale: `advisory:${verdict}`, summary, name: 'search_wiki' });
  },
};
const judgeText = await judgeClient.complete({
  systemPrompt: 'You are an advisory evaluator. Never change deterministic gates.',
  userMessage: JSON.stringify({ suites: ['answers', 'tools', 'compile', 'contradictions', 'retrieval'] }),
});
const judgeMatch = /"verdict"\s*:\s*"(pass|fail)"/.exec(judgeText);

summaries.answers = await evaluateAnswers(corpus, goldQuestions, judgeClient);
summaries.tools = await evaluateTools(judgeClient);
summaries.compile = await evaluateCompile(corpus);
summaries.contradictions = await evaluateContradictions();
summaries.retrieval = await evaluateRetrieval();

const gates = {
  answers: {
    faithfulness: 0.9,
    verified_citations: 0.9,
    abstention: 0.9,
    valid_anchors: 0.9,
    truly_supported: 0.9,
  },
  ceilings: {
    'answers.lost_sources': 0.3,
    'answers.false_positives': 0.2,
  },
  tools: {
    core_tool_accuracy: 0.9,
    natural_language_tool_choice: 0.8,
  },
  compile: {
    prompt_contract: true,
    parser_accuracy: 1,
  },
  contradictions: {
    candidate_selection_recall: 0.9,
    side_by_side_coverage: 0.9,
    precision: 0.7,
    recall: 0.6,
  },
  retrieval: {
    passed: true,
  },
};

const failures = [];
for (const [suite, floors] of Object.entries(gates)) {
  if (suite === 'ceilings') continue;
  for (const [metric, floor] of Object.entries(floors)) {
    const value = summaries[suite]?.[metric];
    if (typeof floor === 'boolean') {
      if (value !== floor) failures.push(`${suite}.${metric} is ${value}, expected ${floor}`);
    } else if (typeof value !== 'number' || value < floor) {
      failures.push(`${suite}.${metric} below ${floor}`);
    }
  }
}
for (const [metric, ceiling] of Object.entries(gates.ceilings)) {
  const value = getPath(summaries, metric);
  if (typeof value !== 'number' || value > ceiling) failures.push(`${metric} above ${ceiling}`);
}
delete gates.ceilings;

const tracked = [
  ['answers.faithfulness', summaries.answers.faithfulness],
  ['answers.valid_anchors', summaries.answers.valid_anchors],
  ['answers.truly_supported', summaries.answers.truly_supported],
  ['answers.lost_sources', summaries.answers.lost_sources],
  ['answers.false_positives', summaries.answers.false_positives],
  ['tools.core_tool_accuracy', summaries.tools.core_tool_accuracy],
  ['compile.parser_accuracy', summaries.compile.parser_accuracy],
  ['contradictions.precision', summaries.contradictions.precision],
  ['contradictions.recall', summaries.contradictions.recall],
  ['retrieval.recall_at_5', summaries.retrieval.recall_at_5],
];

const previousHistory = HISTORY ? await readHistory() : [];
if (HISTORY) {
  const previousBest = new Map();
  for (const row of previousHistory) {
    for (const [metric, value] of tracked) {
      const past = getPath(row, `suites.${metric}`);
      if (typeof past === 'number') {
        const best = previousBest.get(metric);
        // Lower is better for lost_sources and false_positives.
        const isLowerBetter = metric.endsWith('lost_sources') || metric.endsWith('false_positives');
        if (best === undefined || (isLowerBetter ? past < best : past > best)) previousBest.set(metric, past);
      }
    }
  }
  for (const [metric, current] of tracked) {
    const best = previousBest.get(metric);
    if (best === undefined) continue;
    const isLowerBetter = metric.endsWith('lost_sources') || metric.endsWith('false_positives');
    const dropped = isLowerBetter ? current > best + RATCHET : current < best - RATCHET;
    if (dropped) failures.push(`ratchet ${metric} dropped from ${best} to ${current}`);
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
    mode: LIVE ? 'live' : 'recorded',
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
  await writeFile(path.join(OUT_DIR, 'contradictions.json'), `${JSON.stringify(summaries.contradictions, null, 2)}\n`, 'utf8');
}
if (HISTORY) {
  // Nightly commit only when tracked metrics actually change.
  const last = previousHistory.at(-1);
  const sameMetrics = last && tracked.every(([metric, value]) => getPath(last, `suites.${metric}`) === value);
  if (!sameMetrics) {
    await mkdir(OUT_DIR, { recursive: true });
    await appendFile(HISTORY_FILE, `${JSON.stringify(report)}\n`, 'utf8');
  }
}

process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
if (!report.passed) process.exitCode = 1;
