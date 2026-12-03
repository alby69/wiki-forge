import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { resolvePythonCommand, spawnPythonSync } from '@backend/server/process/pythonProcessClient';

const MOCK_LLM = path.resolve(process.cwd(), 'tests/e2e/fixtures/mock-local-llm.mjs');

function restoreEnv(key: 'WIKIFORGE_PYTHON_BIN' | 'WIKIFORGE_PYTHON', value: string | undefined): void {
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
}

describe('Python process command resolution', () => {
  it('accepts a .mjs override by probing it through Node', () => {
    const originalBin = process.env.WIKIFORGE_PYTHON_BIN;
    const originalPython = process.env.WIKIFORGE_PYTHON;
    try {
      process.env.WIKIFORGE_PYTHON_BIN = MOCK_LLM;
      delete process.env.WIKIFORGE_PYTHON;
      assert.equal(resolvePythonCommand(), MOCK_LLM);
    } finally {
      restoreEnv('WIKIFORGE_PYTHON_BIN', originalBin);
      restoreEnv('WIKIFORGE_PYTHON', originalPython);
    }
  });

  it('spawns a .mjs override through Node', () => {
    const result = spawnPythonSync(MOCK_LLM, [], {
      input: JSON.stringify({ userMessage: 'ping' }),
      encoding: 'utf8',
    });
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout ?? '', /Risposta E2E/);
  });
});
