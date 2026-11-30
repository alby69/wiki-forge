import { describe, it } from 'node:test';
import assert from 'node:assert';
import { threeWayMerge } from '@shared/domain/threeWayMerge';

describe('threeWayMerge', () => {
  it('returns theirs when ours unchanged', () => {
    const r = threeWayMerge('a\nb\nc', 'a\nb\nc', 'a\nB\nc');
    assert.equal(r.merged, 'a\nB\nc');
    assert.equal(r.hasConflicts, false);
  });
  it('returns ours when theirs unchanged', () => {
    const r = threeWayMerge('a\nb\nc', 'a\nB\nc', 'a\nb\nc');
    assert.equal(r.merged, 'a\nB\nc');
  });
  it('merges disjoint edits', () => {
    const r = threeWayMerge('a\nb\nc\nd', 'a\nB\nc\nd', 'a\nb\nc\nD');
    assert.equal(r.merged, 'a\nB\nc\nD');
    assert.equal(r.hasConflicts, false);
  });
  it('conflicts on same line', () => {
    const r = threeWayMerge('a\nb\nc', 'a\nX\nc', 'a\nY\nc');
    assert.equal(r.hasConflicts, true);
    assert.ok(r.merged.includes('<<<<<<< ours'));
  });
});
