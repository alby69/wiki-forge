export const PRIVACY_MODES = ['normal', 'airgapped'] as const;

export type PrivacyMode = (typeof PRIVACY_MODES)[number];

export const AIRGAPPED_CLOUD_PROVIDERS = new Set([
  'anthropic',
  'openai_compatible',
  'opencode',
]);

export function isPrivacyMode(value: unknown): value is PrivacyMode {
  return typeof value === 'string' && (PRIVACY_MODES as readonly string[]).includes(value);
}

export function parsePrivacyMode(text: string): PrivacyMode {
  let section = '';
  let mode: PrivacyMode = 'normal';
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const sectionMatch = /^\[([^\]]+)\]$/.exec(line);
    if (sectionMatch) {
      section = sectionMatch[1].trim();
      continue;
    }
    if (section !== 'privacy') continue;
    const assignment = /^mode\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s#]+))/.exec(line);
    if (!assignment) continue;
    const value = assignment[1] ?? assignment[2] ?? assignment[3];
    if (!isPrivacyMode(value)) {
      throw new Error(`Invalid [privacy].mode '${value}': expected ${PRIVACY_MODES.join(' or ')}`);
    }
    mode = value;
  }
  const override = process.env.WIKI_FORGE_PRIVACY_MODE?.trim();
  if (override) {
    if (!isPrivacyMode(override)) {
      throw new Error(`Invalid WIKI_FORGE_PRIVACY_MODE '${override}': expected ${PRIVACY_MODES.join(' or ')}`);
    }
    return override;
  }
  return mode;
}
