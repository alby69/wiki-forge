#!/usr/bin/env node
import { readFileSync } from 'node:fs';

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
const text = message.includes('Ingest raw file')
  ? [
      '---',
      'type: Concept',
      'title: E2E Compiled Note',
      'description: Deterministic note produced by the E2E mock LLM',
      'status: stable',
      'tags: [e2e]',
      'generated:',
      '  by: process:e2e-mock',
      '  at: "2026-11-26T00:00:00Z"',
      'verified: []',
      'sources: []',
      '---',
      '',
      '# E2E Compiled Note',
      '',
      'Nota deterministica generata dal mock LLM per il flusso Carica → Compila → Chiedi.',
    ].join('\n')
  : 'Risposta E2E: la wiki è pronta.';

process.stdout.write(`${JSON.stringify({ delta: text })}\n`);
