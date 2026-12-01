import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeP95, checkThresholds, DEFAULT_THRESHOLDS } from '../scripts/bench.mjs';

describe('bench helpers', () => {
  it('computeP95 is deterministic', () => {
    const values = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
    assert.equal(computeP95(values), computeP95([...values].reverse()));
  });

  it('computeP95 returns 95th percentile', () => {
    const values = Array.from({ length: 100 }, (_, i) => i + 1);
    assert.equal(computeP95(values), 95);
  });

  it('checkThresholds passes good results', () => {
    const result = { count: 1000, startupMs: 10, indexingMs: 10, searchP95Ms: 1, graphDtoMs: 1, sseFanoutMs: 0.1, auditMs: 1, reindexMs: 1 };
    const verdict = checkThresholds([result], { 1000: { startupMs: 1000, indexingMs: 1000, searchP95Ms: 50, graphDtoMs: 200, sseFanoutMs: 1, auditMs: 200, reindexMs: 1000 } });
    assert.equal(verdict.ok, true);
    assert.deepEqual(verdict.failures, []);
  });

  it('checkThresholds rejects an artificial regression', () => {
    const result = { count: 10000, startupMs: 10, indexingMs: 10, searchP95Ms: 10_000, graphDtoMs: 1, sseFanoutMs: 0.1, auditMs: 1, reindexMs: 1 };
    const verdict = checkThresholds([result], { 10000: { startupMs: 1000, indexingMs: 20000, searchP95Ms: 200, graphDtoMs: 15000, sseFanoutMs: 1, auditMs: 15000, reindexMs: 25000 } });
    assert.equal(verdict.ok, false);
    assert.ok(verdict.failures.length > 0);
  });

  it('DEFAULT_THRESHOLDS covers sizes', () => {
    assert.ok(DEFAULT_THRESHOLDS[1000]);
    assert.ok(DEFAULT_THRESHOLDS[10000]);
    assert.ok(DEFAULT_THRESHOLDS[50000]);
  });
});
