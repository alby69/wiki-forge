import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { COMMAND_MANIFEST } from '@shared/api/generated/commandManifest.generated';
import {
  estimateMcpToolTokens,
  lintMcpToolProfiles,
  profilesForTool,
} from '@shared/mcp/profiles';
import { loadMcpProfile } from '@backend/mcp/config';

describe('Profili tool MCP (Fase 106)', () => {
  it('classifica tutti i tool e mantiene core minimo e non mutante', () => {
    const errors = lintMcpToolProfiles(COMMAND_MANIFEST.mcpTools);
    assert.deepEqual(errors, []);
    const core = COMMAND_MANIFEST.mcpTools.filter((tool) => tool.profiles.includes('core'));
    assert.ok(core.length > 0 && core.length <= 15);
    assert.ok(core.every((tool) => !tool.mutating));
    const tokens = core.reduce((total, tool) => total + estimateMcpToolTokens(tool), 0);
    assert.ok(tokens <= 3000);
  });

  it('rifiuta tool non classificati e profili sconosciuti', () => {
    const base = COMMAND_MANIFEST.mcpTools[0];
    const unclassified = lintMcpToolProfiles([{ ...base, profiles: [] }]);
    assert.ok(unclassified.some((error) => error.includes('not assigned')));
    const unknown = lintMcpToolProfiles([{ ...base, profiles: ['superadmin' as never] }]);
    assert.ok(unknown.some((error) => error.includes('unknown MCP profile')));
  });

  it('assegna sempre almeno un profilo valido', () => {
    for (const tool of COMMAND_MANIFEST.mcpTools) {
      const profiles = profilesForTool(tool);
      assert.ok(profiles.length > 0, tool.name);
    }
  });

  it('legge il profilo da config e permette override env', () => {
    const root = mkdtempSync(join(tmpdir(), 'wf-mcp-profile-'));
    mkdirSync(join(root, 'config'));
    writeFileSync(join(root, 'config', 'config.toml'), '[mcp]\nprofile = "review"\n', 'utf-8');
    assert.equal(loadMcpProfile(root, {}), 'review');
    assert.equal(loadMcpProfile(root, { WIKI_FORGE_MCP_PROFILE: 'study' }), 'study');
  });
});
