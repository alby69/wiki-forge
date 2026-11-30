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

test('eval e2e suites pass with deterministic mock data', async t => {
  const outDir = await mkdtemp(path.join(tmpdir(), 'wiki-forge-eval-e2e-'));
  t.after(async () => {
    await rm(outDir, { recursive: true, force: true });
  });

  const result = await invoke(['--out-dir', outDir, '--write', '--date', '2026-01-01T00:00:00Z']);
  assert.equal(result.code, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.passed, true);
  assert.equal(report.suites.answers.claim_count, 12);
  assert.equal(report.suites.tools.request_count, 45);
  assert.equal(report.suites.tools.core_tool_accuracy, 1);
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
