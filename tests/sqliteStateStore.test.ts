import { describe, it, before, after } from 'node:test';
import assert from 'node:assert';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as os from 'node:os';
import { createSqliteStateStore } from '@backend/server/state/sqliteStore';
import { StateConflictError, type StateStore } from '@backend/server/state/types';

describe('sqlite state store', () => {
  let tmpDir: string;
  let dbPath: string;
  const stores: StateStore[] = [];

  before(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'wf-sqlite-'));
    dbPath = path.join(tmpDir, 'state.sqlite');
  });

  after(async () => {
    // Windows keeps the SQLite file locked until every connection is closed.
    for (const store of stores) store.close?.();
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('put/get/remove and version conflict', async () => {
    const store = createSqliteStateStore(dbPath);
    stores.push(store);
    const e1 = await store.put('k', { a: 1 });
    assert.equal(e1.version, 1);
    const got = await store.get<{ a: number }>('k');
    assert.deepEqual(got?.value, { a: 1 });
    await assert.rejects(() => store.put('k', { a: 2 }, 0), StateConflictError);
    const e2 = await store.put('k', { a: 2 }, 1);
    assert.equal(e2.version, 2);
    // wrong version throws
    await assert.rejects(() => store.remove('k', 1), StateConflictError);
    assert.equal(await store.remove('k', 2), true);
    assert.equal(await store.get('k'), null);
  });

  it('append/readAll', async () => {
    const store = createSqliteStateStore(dbPath);
    stores.push(store);
    await store.append('ev', { x: 1 });
    await store.append('ev', { x: 2 });
    const all = await store.readAll<{ x: number }>('ev');
    assert.deepEqual(all, [{ x: 1 }, { x: 2 }]);
  });

  it('concurrent writes do not corrupt', async () => {
    const store = createSqliteStateStore(dbPath);
    stores.push(store);
    await store.put('c', 0);
    const results = await Promise.allSettled([
      store.put('c', 1, 1),
      store.put('c', 2, 1),
    ]);
    const fulfilled = results.filter((r) => r.status === 'fulfilled');
    const rejected = results.filter((r) => r.status === 'rejected');
    assert.equal(fulfilled.length, 1);
    assert.equal(rejected.length, 1);
    const final = await store.get<number>('c');
    assert.ok(final && (final.value === 1 || final.value === 2));
  });
});
