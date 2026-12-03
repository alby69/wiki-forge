#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';

// Cross-platform wrapper: `PYTHONPATH=.:scripts python3 ...` only works in
// POSIX shells, so npm scripts delegate the env setup to Node instead.
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const python = process.env.PYTHON ?? 'python3';
const separator = process.platform === 'win32' ? ';' : ':';
const env = {
  ...process.env,
  PYTHONPATH: ['.', 'scripts'].join(separator),
};

const result = spawnSync(python, ['-m', 'pytest', ...process.argv.slice(2)], {
  cwd: REPO_ROOT,
  env,
  stdio: 'inherit',
});

if (result.error) {
  console.error(`Failed to start ${python}: ${result.error.message}`);
  process.exit(1);
}

process.exit(result.status ?? 1);
