import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  conflictBlocks,
  hasConflictMarkers,
  parseConflicts,
  resolveConflicts,
} from '@shared/domain/conflictBlocks';

describe('conflictBlocks', () => {
  const merged = [
    'a',
    '<<<<<<< ours',
    'ours line 1',
    'ours line 2',
    '=======',
    'theirs line',
    '>>>>>>> theirs',
    'b',
    '<<<<<<< ours',
    'ours second',
    '=======',
    'theirs second',
    '>>>>>>> theirs',
    'c',
  ].join('\n');

  it('parses text and conflict segments without losing bytes', () => {
    const segments = parseConflicts(merged);
    assert.deepEqual(segments.map((segment) => segment.type), ['text', 'conflict', 'text', 'conflict', 'text']);
    const blocks = conflictBlocks(merged);
    assert.equal(blocks.length, 2);
    assert.equal(blocks[0].id, 1);
    assert.equal(blocks[0].ours, 'ours line 1\nours line 2');
    assert.equal(blocks[0].theirs, 'theirs line');
    assert.equal(blocks[1].id, 2);
    assert.equal(blocks[1].ours, 'ours second');
    assert.equal(blocks[1].theirs, 'theirs second');
  });

  it('resolves ours, theirs, both and custom text per block', () => {
    const result = resolveConflicts(merged, { 1: 'ours', 2: 'both' });
    assert.equal(result.unresolved, 0);
    assert.equal(result.text, 'a\nours line 1\nours line 2\nb\nours second\ntheirs second\nc');

    const custom = resolveConflicts(merged, { 1: 'manual resolution', 2: 'theirs' });
    assert.equal(custom.text, 'a\nmanual resolution\nb\ntheirs second\nc');
  });

  it('keeps unresolved markers and counts them', () => {
    const result = resolveConflicts(merged, { 2: 'theirs' });
    assert.equal(result.unresolved, 1);
    assert.equal(hasConflictMarkers(result.text), true);
    assert.match(result.text, /<<<<<<< ours\nours line 1/);
  });

  it('treats an unterminated conflict as plain text', () => {
    const broken = 'a\n<<<<<<< ours\nours\n=======\ntheirs';
    const segments = parseConflicts(broken);
    assert.equal(segments.some((segment) => segment.type === 'conflict'), false);
    assert.equal(hasConflictMarkers(broken), false);
  });
});
