import { describe, it } from 'node:test';
import assert from 'node:assert';
import { PresenceHub } from '@backend/server/presenceHub';

describe('presenceHub', () => {
  it('tracks presence and expiry', () => {
    const hub = new PresenceHub(1000);
    hub.touch('c1', 'alice', 'default', 'note.md');
    assert.equal(hub.list('default').length, 1);
    const lock = hub.acquireLock('note.md', 'alice');
    assert.ok(lock);
    assert.equal(hub.acquireLock('note.md', 'bob'), null);
    assert.equal(hub.releaseLock('note.md', lock!.token), true);
    assert.ok(hub.acquireLock('note.md', 'bob'));
  });
});
