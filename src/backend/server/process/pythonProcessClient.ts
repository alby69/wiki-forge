import { spawn, spawnSync, type ChildProcess, type ChildProcessWithoutNullStreams, type SpawnOptions, type SpawnSyncOptions, type SpawnSyncReturns } from 'node:child_process';
import { spawnManaged, runScript, type ManagedProcess, type ScriptRunOptions, type ScriptRunResult } from './scriptRunner';
import { evaluateEgressSync } from '@shared/domain/egressPolicy';

function probe(command: string): boolean {
  try {
    return spawnSync(command, ['--version'], { stdio: 'ignore' }).status === 0;
  } catch {
    return false;
  }
}

export function resolvePythonCommand(): string {
  if (process.env.WIKIFORGE_PYTHON_BIN && probe(process.env.WIKIFORGE_PYTHON_BIN)) {
    return process.env.WIKIFORGE_PYTHON_BIN;
  }
  if (process.env.WIKIFORGE_PYTHON && probe(process.env.WIKIFORGE_PYTHON)) {
    return process.env.WIKIFORGE_PYTHON;
  }
  if (probe('python3')) return 'python3';
  if (probe('python')) return 'python';
  return process.env.WIKIFORGE_PYTHON || process.env.WIKIFORGE_PYTHON_BIN || 'python3';
}

export function pythonCommand(): string {
  return resolvePythonCommand();
}

function enforceEgressArgs(args: readonly unknown[]): void {
  for (const arg of args) {
    if (typeof arg === 'string' && /^https?:\/\//i.test(arg)) {
      const decision = evaluateEgressSync(arg);
      if (!decision.allowed) throw new Error(`Egress blocked: ${decision.reason}`);
    }
  }
}

export function spawnPython(command: string, args: readonly string[], options?: SpawnOptions): ChildProcessWithoutNullStreams {
  enforceEgressArgs(args);
  return (options ? spawn(command, [...args], options) : spawn(command, [...args])) as ChildProcessWithoutNullStreams;
}

export function spawnPythonSync(command: string, args: readonly string[], options?: SpawnSyncOptions): SpawnSyncReturns<string> {
  enforceEgressArgs(args);
  return spawnSync(command, [...args], options) as SpawnSyncReturns<string>;
}

export function spawnPythonManaged(options: ScriptRunOptions): ManagedProcess {
  enforceEgressArgs(options.args ?? []);
  return spawnManaged(options);
}

export async function runPythonScript(options: ScriptRunOptions): Promise<ScriptRunResult> {
  enforceEgressArgs(options.args ?? []);
  return runScript(options);
}

export { type ManagedProcess, type ScriptRunOptions, type ScriptRunResult };
