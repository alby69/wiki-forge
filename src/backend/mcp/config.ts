import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import * as toml from 'smol-toml';

import { isMcpProfile } from '@shared/mcp/profiles';
import type { McpProfile } from '@shared/mcp/profiles';

function validateProfile(value: unknown, source: string): McpProfile {
  if (!isMcpProfile(value)) {
    throw new Error(`Invalid MCP profile '${String(value)}' in ${source}`);
  }
  return value;
}

export function loadMcpProfile(
  root: string = process.cwd(),
  env: NodeJS.ProcessEnv = process.env,
): McpProfile {
  if (env.WIKI_FORGE_MCP_PROFILE) {
    return validateProfile(env.WIKI_FORGE_MCP_PROFILE, 'WIKI_FORGE_MCP_PROFILE');
  }
  for (const relative of ['config/config.toml', 'config.toml']) {
    const file = join(root, relative);
    if (!existsSync(file)) continue;
    const parsed = toml.parse(readFileSync(file, 'utf-8')) as Record<string, unknown>;
    const section = parsed.mcp as Record<string, unknown> | undefined;
    if (section && 'profile' in section) {
      return validateProfile(section.profile, file);
    }
  }
  return 'core';
}
