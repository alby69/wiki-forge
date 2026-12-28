#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { compileOperationResponse, isCompilePrompt } from './compileResponse.mjs';

const prompt = readFileSync(0, 'utf8');
const text = isCompilePrompt(prompt)
  ? compileOperationResponse(prompt)
  : 'Risposta E2E: la wiki è pronta.';

process.stdout.write(`${JSON.stringify({ type: 'text', part: { type: 'text', text } })}\n`);
