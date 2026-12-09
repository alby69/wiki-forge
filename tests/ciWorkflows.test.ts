import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const root = process.cwd();

function read(relativePath: string): string {
  return fs.readFileSync(path.join(root, relativePath), 'utf8');
}

test('Phase 108 nightly eval seeds retrieval before the ratchet and versions history', () => {
  const nightly = read('.github/workflows/eval-nightly.yml');
  const retrieval = nightly.indexOf('npm run eval:check');
  const ratchet = nightly.indexOf('npm run eval:nightly');
  assert.ok(retrieval >= 0, 'nightly must run the retrieval eval');
  assert.ok(ratchet >= 0, 'nightly must run the end-to-end eval');
  assert.ok(retrieval < ratchet, 'retrieval eval must run before the ratchet');

  // Reports stay regenerable, but the ratchet history must survive a clean
  // checkout for the trend to be meaningful.
  assert.match(nightly, /git add \.wiki-forge\/health\/eval\/history\.jsonl/);
  assert.doesNotMatch(nightly, /git add .*e2e-latest\.json/);
  const ignore = read('.gitignore');
  assert.match(ignore, /!\.wiki-forge\/health\/eval\/history\.jsonl/);
});

test('Security secret scan keeps a narrow gitleaks allowlist for test fixtures', () => {
  const config = read('.gitleaks.toml');
  assert.match(config, /useDefault = true/);
  assert.match(config, /tests\/fsOperations/);
  assert.match(config, /targetRules = \['generic-api-key'\]/);
  const security = read('.github/workflows/security.yml');
  assert.match(security, /gitleaks\/gitleaks-action/);
});
