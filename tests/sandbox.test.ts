import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assertSandboxAvailable,
  buildSandboxInvocation,
  isSandboxAvailable,
  SandboxUnavailableError,
} from '../src/backend/server/process/sandbox';

const spec = {
  rootDir: '/srv/wiki-forge',
  writableDirs: ['/srv/wiki-forge/wiki', '/srv/wiki-forge/.wiki-forge'],
  timeoutSeconds: 60,
  maxMemoryMb: 1024,
};

test('builds a network-less read-only bubblewrap invocation with resource caps', () => {
  process.env.WIKI_FORGE_TEST_SANDBOX = '1';
  const invocation = buildSandboxInvocation('python3', ['script.py'], spec);
  assert.equal(invocation.command, 'prlimit');
  assert.ok(invocation.args.includes('--unshare-net'));
  assert.ok(invocation.args.includes('--die-with-parent'));
  assert.ok(invocation.args.includes('60s'));
  assert.ok(invocation.args.some((arg) => arg.startsWith('--as=1073741824')));
  assert.ok(invocation.args.includes('/srv/wiki-forge/wiki'));
  assert.ok(invocation.args.includes('python3'));
  assert.ok(invocation.args.includes('script.py'));
});

test('fails closed when bubblewrap is unavailable', () => {
  delete process.env.WIKI_FORGE_TEST_SANDBOX;
  const original = isSandboxAvailable();
  if (!original) assert.throws(() => assertSandboxAvailable(), SandboxUnavailableError);
  process.env.WIKI_FORGE_TEST_SANDBOX = '1';
});
