import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as os from 'node:os';
import { loadAclFile, applyAclFileSync } from '@backend/server/auth/aclFile';
import { normalizeRbacConfig } from '@backend/server/auth/rbacConfig';

describe('aclFile', () => {
  let tmpDir: string;
  before(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'wf-acl-'));
    await fs.mkdir(path.join(tmpDir, '.wiki-forge'), { recursive: true });
    await fs.writeFile(path.join(tmpDir, '.wiki-forge', 'acl.toml'), `[scopes]\n"wiki/secret" = ["Admin"]\n`, 'utf-8');
  });
  after(async () => { await fs.rm(tmpDir, { recursive: true, force: true }); });

  it('loads entries and applies to config', async () => {
    const entries = await loadAclFile(tmpDir);
    assert.equal(entries.length, 1);
    assert.equal(entries[0].scope, 'wiki/secret');
    const config = normalizeRbacConfig({ enterprise: { enable_rbac: true, projectAcls: { default: ['Reader'] } } });
    applyAclFileSync(config, tmpDir, 'default');
    assert.deepEqual(config.projectAcls['default/wiki/secret'], ['Admin']);
  });
});
