import * as path from 'node:path';
import * as fs from 'node:fs';
import type { StateEntry, StateStore } from './types';
import { StateConflictError, StateStoreError } from './types';

// node:sqlite ships with Node 22+ but has no bundled type declarations.
const sqlite = require('node:sqlite') as {
  DatabaseSync: new (dbPath: string, options?: { open?: boolean }) => SqliteDatabase;
};

interface SqliteDatabase {
  exec(sql: string): void;
  prepare(sql: string): SqliteStatement;
  close(): void;
}

interface SqliteStatement {
  run(...params: unknown[]): { changes: number; lastInsertRowid: number | bigint };
  get(...params: unknown[]): Record<string, unknown> | undefined;
  all(...params: unknown[]): Record<string, unknown>[];
}

export function createSqliteStateStore(dbPath: string): StateStore {
  const dir = path.dirname(dbPath);
  fs.mkdirSync(dir, { recursive: true });

  const db = new sqlite.DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA synchronous = NORMAL;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS state (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      version INTEGER NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
  db.exec(`
    CREATE TABLE IF NOT EXISTS events (
      key TEXT NOT NULL,
      seq INTEGER NOT NULL,
      event TEXT NOT NULL,
      PRIMARY KEY (key, seq)
    );
  `);

  const readEntry = <T>(key: string): StateEntry<T> | null => {
    const row = db.prepare('SELECT value, version, updated_at FROM state WHERE key = ?').get(key) as
      | { value: string; version: number; updated_at: string }
      | undefined;
    if (!row) return null;
    let parsed: T;
    try {
      parsed = JSON.parse(row.value) as T;
    } catch {
      throw new StateStoreError(`Corrupt state entry for '${key}'`);
    }
    return { value: parsed, version: row.version, updatedAt: row.updated_at };
  };

  return {
    name: 'sqlite',

    async get<T>(key: string): Promise<StateEntry<T> | null> {
      return readEntry<T>(key);
    },

    async put<T>(key: string, value: T, expectedVersion?: number): Promise<StateEntry<T>> {
      const current = readEntry(key);
      const actualVersion = current?.version ?? 0;
      if (expectedVersion !== undefined && expectedVersion !== actualVersion) {
        throw new StateConflictError(key, expectedVersion, actualVersion);
      }
      const entry: StateEntry<T> = {
        value,
        version: actualVersion + 1,
        updatedAt: new Date().toISOString(),
      };
      db.prepare(
        `INSERT INTO state (key, value, version, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT(key) DO UPDATE SET value=excluded.value, version=excluded.version, updated_at=excluded.updated_at`,
      ).run(key, JSON.stringify(entry.value), entry.version, entry.updatedAt);
      return entry;
    },

    async remove(key: string, expectedVersion?: number): Promise<boolean> {
      const current = readEntry(key);
      if (!current) return false;
      if (expectedVersion !== undefined && expectedVersion !== current.version) {
        throw new StateConflictError(key, expectedVersion, current.version);
      }
      const res = db.prepare('DELETE FROM state WHERE key = ?').run(key);
      return (res.changes ?? 0) > 0;
    },

    async append<T>(key: string, event: T): Promise<void> {
      const seqRow = db.prepare('SELECT COALESCE(MAX(seq), 0) AS m FROM events WHERE key = ?').get(key) as
        | { m: number }
        | undefined;
      const seq = (seqRow?.m ?? 0) + 1;
      db.prepare('INSERT INTO events (key, seq, event) VALUES (?, ?, ?)').run(key, seq, JSON.stringify(event));
    },

    async readAll<T>(key: string): Promise<T[]> {
      const rows = db.prepare('SELECT event FROM events WHERE key = ? ORDER BY seq ASC').all(key) as Array<{
        event: string;
      }>;
      return rows.map((r) => JSON.parse(r.event) as T);
    },

    close(): void {
      db.close();
    },
  };
}
