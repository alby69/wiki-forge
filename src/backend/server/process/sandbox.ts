import { spawnSync } from 'node:child_process';

export interface SandboxSpec {
  rootDir: string;
  writableDirs: readonly string[];
  timeoutSeconds: number;
  maxMemoryMb: number;
}

export interface SandboxInvocation {
  command: string;
  args: string[];
}

export class SandboxUnavailableError extends Error {
  constructor() {
    super('Airgapped mode requires bubblewrap (bwrap); no sandbox backend is available');
    this.name = 'SandboxUnavailableError';
  }
}

export function isSandboxAvailable(): boolean {
  if (process.env.WIKI_FORGE_TEST_SANDBOX === '1') return true;
  try {
    return spawnSync('bwrap', ['--version'], { stdio: 'ignore' }).status === 0;
  } catch {
    return false;
  }
}

export function assertSandboxAvailable(): void {
  if (!isSandboxAvailable()) throw new SandboxUnavailableError();
}

/** Build a network-less, read-only bubblewrap command with CPU/RAM/time caps. */
export function buildSandboxInvocation(
  command: string,
  args: readonly string[],
  spec: SandboxSpec,
): SandboxInvocation {
  assertSandboxAvailable();
  const uid = 65534;
  const gid = 65534;
  const cpuSeconds = Math.max(1, Math.floor(spec.timeoutSeconds));
  const memoryBytes = Math.max(64, Math.floor(spec.maxMemoryMb)) * 1024 * 1024;
  const bwrapArgs = [
    '--ro-bind', '/', '/',
    '--dev', '/dev',
    '--proc', '/proc',
    '--tmpfs', '/tmp',
    '--unshare-net',
    '--die-with-parent',
    '--uid', String(uid),
    '--gid', String(gid),
    '--chdir', spec.rootDir,
  ];
  for (const dir of spec.writableDirs) {
    bwrapArgs.push('--bind', dir, dir);
  }
  bwrapArgs.push('--setenv', 'PATH', '/usr/local/bin:/usr/bin:/bin');
  bwrapArgs.push('--', command, ...args);
  return {
    command: 'prlimit',
    args: [
      `--cpu=${cpuSeconds}`,
      `--as=${memoryBytes}`,
      'timeout',
      '--signal=TERM',
      '--kill-after=10s',
      `${cpuSeconds}s`,
      'bwrap',
      ...bwrapArgs,
    ],
  };
}
