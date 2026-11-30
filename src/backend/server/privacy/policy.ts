import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { isPrivacyMode, parsePrivacyMode, type PrivacyMode } from '@shared/privacy/mode';

export { isPrivacyMode, parsePrivacyMode, type PrivacyMode };

export interface PrivacyDecision {
  allowed: boolean;
  reason?: string;
}

export class AirgappedViolation extends Error {
  readonly status = 403;

  constructor(message: string) {
    super(message);
    this.name = 'AirgappedViolation';
  }
}

export async function loadPrivacyMode(rootDir: string = process.cwd()): Promise<PrivacyMode> {
  const candidates = [
    path.resolve(rootDir, 'config/config.toml'),
    path.resolve(rootDir, 'config.toml'),
  ];
  for (const candidate of candidates) {
    try {
      return parsePrivacyMode(await fs.readFile(candidate, 'utf-8'));
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') continue;
      throw err;
    }
  }
  const override = process.env.WIKI_FORGE_PRIVACY_MODE?.trim();
  if (override && isPrivacyMode(override)) return override;
  return 'normal';
}

export function assertNoNetwork(mode: PrivacyMode, action: string): void {
  if (mode === 'airgapped') {
    throw new AirgappedViolation(`${action} is blocked in airgapped mode`);
  }
}

export function evaluateScriptNetwork(scriptRequires: readonly string[] | undefined, mode: PrivacyMode): PrivacyDecision {
  const requiresNetwork = scriptRequires?.includes('network') === true;
  if (requiresNetwork && mode === 'airgapped') {
    return { allowed: false, reason: 'script requires network, which is blocked in airgapped mode' };
  }
  return { allowed: true };
}
