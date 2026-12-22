import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const REPO_ROOT = process.cwd();
const RUNNER = path.join(REPO_ROOT, 'scripts', 'run_eval_e2e.mjs');

type RunResult = { stdout: string; stderr: string; code: number };

async function invoke(args: string[], env: NodeJS.ProcessEnv = {}): Promise<RunResult> {
  try {
    const { stdout, stderr } = await execFileAsync(process.execPath, ['--import', 'tsx', RUNNER, ...args], {
      cwd: REPO_ROOT,
      env: { ...process.env, ...env },
      maxBuffer: 4 * 1024 * 1024,
    });
    return { stdout, stderr, code: 0 };
  } catch (caught) {
    const error = caught as { stdout?: string; stderr?: string; code?: number };
    return { stdout: error.stdout ?? '', stderr: error.stderr ?? '', code: error.code ?? 1 };
  }
}

test('eval e2e suites pass with deterministic recorded responses', async t => {
  const outDir = await mkdtemp(path.join(tmpdir(), 'wiki-forge-eval-e2e-'));
  t.after(async () => {
    await rm(outDir, { recursive: true, force: true });
  });

  const result = await invoke(['--out-dir', outDir, '--write', '--date', '2026-01-01T00:00:00Z']);
  assert.equal(result.code, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.passed, true);
  assert.equal(report.judge.mode, 'recorded');
  assert.equal(report.suites.answers.claim_count, 12);
  assert.equal(report.suites.answers.recorded_count, 12);
  assert.ok(report.suites.answers.valid_anchors >= 0.9);
  assert.ok(report.suites.answers.truly_supported >= 0.9);
  assert.equal(report.suites.answers.false_positives, 0);
  assert.equal(report.suites.tools.label, 'contratto tool');
  assert.equal(report.suites.tools.request_count, 45);
  assert.equal(report.suites.tools.correct, 45);
  assert.ok(report.suites.tools.core_tool_accuracy >= 0.9);
  assert.equal(report.suites.tools.natural_language_tool_choice, 1);
  assert.equal(report.suites.compile.parser_accuracy, 1);
  assert.equal(report.suites.compile.prompt_contract, true);
  assert.equal(report.suites.contradictions.annotated_pairs, 36);
  assert.equal(report.suites.contradictions.explicit_relation_pairs, 0);
  assert.ok(report.suites.contradictions.precision >= 0.7);
  assert.ok(report.suites.contradictions.recall >= 0.6);
  assert.equal(report.judge.advisory, true);
  assert.equal(report.judge.affectsGate, false);

  const written = JSON.parse(await readFile(path.join(outDir, 'e2e-latest.json'), 'utf8'));
  assert.equal(written.passed, true);
});

test('eval e2e ratchet intercepts artificial tool regression', async t => {
  const outDir = await mkdtemp(path.join(tmpdir(), 'wiki-forge-eval-ratchet-'));
  t.after(async () => {
    await rm(outDir, { recursive: true, force: true });
  });

  const baseline = await invoke(['--out-dir', outDir, '--history', '--date', '2026-01-01T00:00:00Z']);
  assert.equal(baseline.code, 0, baseline.stderr);
  const regressed = await invoke([
    '--out-dir',
    outDir,
    '--history',
    '--date',
    '2026-01-02T00:00:00Z',
    '--degrade-tools',
  ]);
  assert.equal(regressed.code, 1);
  const report = JSON.parse(regressed.stdout);
  assert.ok(report.failures.some((failure: string) => failure.startsWith('ratchet tools.core_tool_accuracy')));

  const history = await readFile(path.join(outDir, 'history.jsonl'), 'utf8');
  assert.equal(history.trim().split('\n').length, 2);
});

test('eval e2e nightly history appends only when metrics change', async t => {
  const outDir = await mkdtemp(path.join(tmpdir(), 'wiki-forge-eval-nightly-'));
  t.after(async () => {
    await rm(outDir, { recursive: true, force: true });
  });

  const first = await invoke(['--out-dir', outDir, '--history', '--date', '2026-01-01T00:00:00Z']);
  assert.equal(first.code, 0, first.stderr);
  const unchanged = await invoke(['--out-dir', outDir, '--history', '--date', '2026-01-02T00:00:00Z']);
  assert.equal(unchanged.code, 0, unchanged.stderr);
  const history = await readFile(path.join(outDir, 'history.jsonl'), 'utf8');
  assert.equal(history.trim().split('\n').length, 1);
});

test('breaking the compile prompt or parser fails eval', async t => {
  const outDir = await mkdtemp(path.join(tmpdir(), 'wiki-forge-eval-compile-'));
  t.after(async () => {
    await rm(outDir, { recursive: true, force: true });
  });

  const broken = await invoke(['--out-dir', outDir, '--degrade-compile']);
  assert.equal(broken.code, 1);
  const report = JSON.parse(broken.stdout);
  assert.equal(report.passed, false);
  assert.ok(report.failures.includes('compile.prompt_contract is false, expected true'));
});

test('degrading recorded answers fails anchor gate', async t => {
  const outDir = await mkdtemp(path.join(tmpdir(), 'wiki-forge-eval-answers-'));
  t.after(async () => {
    await rm(outDir, { recursive: true, force: true });
  });

  const result = await invoke(['--out-dir', outDir, '--degrade-answers']);
  assert.equal(result.code, 1);
  const report = JSON.parse(result.stdout);
  assert.ok(report.failures.some((failure: string) => failure.startsWith('answers.valid_anchors')));
});

test('eval e2e judge verdict is advisory and never changes the gate', async t => {
  const outDir = await mkdtemp(path.join(tmpdir(), 'wiki-forge-eval-judge-'));
  t.after(async () => {
    await rm(outDir, { recursive: true, force: true });
  });

  const result = await invoke(['--out-dir', outDir, '--date', '2026-01-01T00:00:00Z'], {
    WIKI_FORGE_EVAL_JUDGE: 'wrong',
  });
  assert.equal(result.code, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.judge.verdict, 'fail');
  assert.equal(report.judge.affectsGate, false);
  assert.equal(report.passed, true);
});
