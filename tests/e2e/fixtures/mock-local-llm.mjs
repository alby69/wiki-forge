#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { compileOperationResponse, isCompilePrompt } from './compileResponse.mjs';

if (process.argv.includes('--version')) {
  process.stdout.write('mock-local-llm 1.0\n');
  process.exit(0);
}

const raw = readFileSync(0, 'utf8').trim();
let payload = {};
if (raw) {
  try {
    payload = JSON.parse(raw);
  } catch {
    payload = {};
  }
}
const message = typeof payload.userMessage === 'string' ? payload.userMessage : '';
const text = isCompilePrompt(message)
  ? compileOperationResponse(message)
  : 'Risposta E2E: la wiki è pronta.';

process.stdout.write(`${JSON.stringify({ delta: text })}\n`);
