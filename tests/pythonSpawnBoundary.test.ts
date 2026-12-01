import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';

const ROOT = process.cwd();
const ALLOWED = 'src/backend/server/process/pythonProcessClient.ts';

async function collectFiles(dir: string): Promise<string[]> {
  const out: string[] = [];
  async function walk(current: string): Promise<void> {
    let entries;
    try {
      entries = await fs.readdir(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
      } else if (entry.isFile()) {
        out.push(full);
      }
    }
  }
  await walk(dir);
  return out;
}

function isSourceFile(file: string): boolean {
  return /\.(ts|js|mjs|cjs|py)$/.test(file);
}

describe('Python spawn boundary gate', () => {
  it('only pythonProcessClient.ts spawns or execs a Python interpreter or .py script', async () => {
    const files = [
      ...(await collectFiles(path.join(ROOT, 'src'))),
      ...(await collectFiles(path.join(ROOT, 'bin'))),
    ].filter(isSourceFile);

    const offenders: string[] = [];
    const pattern = /\b(spawn|spawnSync|execFile|execFileSync|execSync|exec)\s*\([^)]*(python|\.py)/s;
    for (const file of files) {
      const rel = path.relative(ROOT, file).replace(/\\/g, '/');
      if (rel === ALLOWED) continue;
      const content = await fs.readFile(file, 'utf-8');
      if (pattern.test(content)) {
        offenders.push(rel);
      }
    }
    assert.deepEqual(offenders, [], `Files spawning Python outside the boundary: ${offenders.join(', ')}`);
  });
});
