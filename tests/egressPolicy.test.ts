import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateEgressSync, evaluateEgress, getEgressAuditLog, clearEgressAuditLog, isPrivateIp } from '@shared/domain/egressPolicy';

describe('egress policy', () => {
  beforeEach(() => clearEgressAuditLog());

  it('blocks metadata IP', () => {
    const d = evaluateEgressSync('http://169.254.169.254/latest/meta-data/');
    assert.equal(d.allowed, false);
    assert.ok(getEgressAuditLog().length === 1);
  });

  it('blocks localhost', () => {
    const d = evaluateEgressSync('http://localhost:11434/api/chat');
    assert.equal(d.allowed, false);
  });

  it('blocks private ranges', () => {
    assert.equal(isPrivateIp('10.0.0.1'), true);
    assert.equal(isPrivateIp('192.168.1.1'), true);
    assert.equal(isPrivateIp('172.16.0.1'), true);
    assert.equal(evaluateEgressSync('http://10.0.0.1/x').allowed, false);
  });

  it('allows public host', () => {
    const d = evaluateEgressSync('https://example.com/x');
    assert.equal(d.allowed, true);
  });

  it('enforces allowlist hosts', () => {
    const d = evaluateEgressSync('https://evil.com/x', { allowedHosts: ['example.com'] });
    assert.equal(d.allowed, false);
    const ok = evaluateEgressSync('https://example.com/x', { allowedHosts: ['example.com'] });
    assert.equal(ok.allowed, true);
  });

  it('enforces schemes', () => {
    const d = evaluateEgressSync('ftp://example.com/x');
    assert.equal(d.allowed, false);
  });

  it('blocks DNS resolving to private', async () => {
    const d = await evaluateEgress('https://example.com/x', {}, { resolve: async () => ['127.0.0.1'] });
    assert.equal(d.allowed, false);
  });

  it('records every decision', () => {
    evaluateEgressSync('https://example.com/a');
    assert.equal(getEgressAuditLog().length, 1);
  });
});
