import { spawn, spawnSync, type ChildProcess, type ChildProcessWithoutNullStreams, type SpawnOptions, type SpawnSyncOptions, type SpawnSyncReturns } from 'node:child_process';
import { spawnManaged, runScript, type ManagedProcess, type ScriptRunOptions, type ScriptRunResult } from './scriptRunner';
import { evaluateEgressSync } from '@shared/domain/egressPolicy';

function isNodeScript(command: string): boolean {
  return /\.(?:mjs|cjs|js)$/i.test(command);
}

/** Windows cannot execute a `.mjs` shebang directly; route it through Node. */
function commandInvocation(command: string, args: readonly string[]): { command: string; args: string[] } {
  return isNodeScript(command)
    ? { command: process.execPath, args: [command, ...args] }
    : { command, args: [...args] };
}

function probe(command: string): boolean {
  const invocation = commandInvocation(command, ['--version']);
  try {
    return spawnSync(invocation.command, invocation.args, { stdio: 'ignore' }).status === 0;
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
  const invocation = commandInvocation(command, args);
  return (options ? spawn(invocation.command, invocation.args, options) : spawn(invocation.command, invocation.args)) as ChildProcessWithoutNullStreams;
}

export function spawnPythonSync(command: string, args: readonly string[], options?: SpawnSyncOptions): SpawnSyncReturns<string> {
  enforceEgressArgs(args);
  const invocation = commandInvocation(command, args);
  return spawnSync(invocation.command, invocation.args, options) as SpawnSyncReturns<string>;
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
