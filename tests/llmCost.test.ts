import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import * as path from 'node:path';

import {
  llmMetrics,
  estimateCostUsd,
  pricingFor,
  recordLlmCall,
  renderLlmPrometheus,
  LlmBudgetExceededError,
} from '../src/backend/server/observability/llmObservability';
import { InstrumentedLlmClient } from '../src/backend/server/observability/llmClientWrapper';
import type { LlmClient, LlmCompletionParams } from '../src/backend/server/llmClient';

function resetMetrics(): void {
  llmMetrics.calls = 0;
  llmMetrics.tokens = 0;
  llmMetrics.tokensIn = 0;
  llmMetrics.tokensOut = 0;
  llmMetrics.errors = 0;
  llmMetrics.latencyMs = 0;
  llmMetrics.estimatedCostUsd = 0;
  llmMetrics.byProvider = {};
  llmMetrics.byCommand = {};
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

test('estimateCostUsd: per-provider pricing, local is free, output costs more than input', () => {
  assert.equal(estimateCostUsd('local', 'x', 1000, 1000), 0);
  assert.equal(estimateCostUsd('ollama', 'x', 1000, 1000), 0);
  assert.equal(estimateCostUsd('mock', 'x', 1000, 1000), 0);
  assert.ok(estimateCostUsd('openai', 'gpt', 1000, 0) > 0);
  assert.ok(estimateCostUsd('openai', 'gpt', 0, 1000) > estimateCostUsd('openai', 'gpt', 1000, 0));
  // unknown provider falls back to a non-zero default
  assert.ok(estimateCostUsd('unknown-provider', 'x', 1000, 1000) > 0);
  assert.ok(pricingFor('openai').outputPer1k > pricingFor('openai').inputPer1k);
  assert.equal(estimateCostUsd('openai', 'gpt', 0, 0), 0);
});

test('recordLlmCall: accumulates tokens in/out, estimated cost, and breakdown per provider and command', () => {
  resetMetrics();
  recordLlmCall({ tokens: 150, latencyMs: 10, error: false, provider: 'openai', model: 'gpt', command: 'consult', tokensIn: 100, tokensOut: 50 });
  recordLlmCall({ tokens: 150, latencyMs: 20, error: false, provider: 'openai', model: 'gpt', command: 'note', tokensIn: 100, tokensOut: 50 });
  recordLlmCall({ tokens: 30, latencyMs: 5, error: true, provider: 'anthropic', model: 'claude', command: 'consult', tokensIn: 30, tokensOut: 0 });

  assert.equal(llmMetrics.calls, 3);
  assert.equal(llmMetrics.tokens, 330);
  assert.equal(llmMetrics.tokensIn, 230);
  assert.equal(llmMetrics.tokensOut, 100);
  assert.equal(llmMetrics.errors, 1);
  assert.ok(llmMetrics.estimatedCostUsd > 0);

  const openai = llmMetrics.byProvider['openai'];
  assert.equal(openai.calls, 2);
  assert.equal(openai.tokens, 300);
  assert.equal(openai.tokensIn, 200);
  assert.equal(openai.tokensOut, 100);
  assert.ok(openai.estimatedCostUsd > 0);

  const anthropic = llmMetrics.byProvider['anthropic'];
  assert.equal(anthropic.calls, 1);
  assert.equal(anthropic.errors, 1);

  const consult = llmMetrics.byCommand['consult'];
  assert.equal(consult.calls, 2); // one openai + one anthropic
  assert.ok(consult.estimatedCostUsd > 0);
  assert.equal(llmMetrics.byCommand['note'].calls, 1);

  // Sum of per-provider cost equals the global estimated cost.
  const sumProviders = Object.values(llmMetrics.byProvider).reduce((a, b) => a + b.estimatedCostUsd, 0);
  assert.ok(Math.abs(sumProviders - llmMetrics.estimatedCostUsd) < 1e-9, `${sumProviders} vs ${llmMetrics.estimatedCostUsd}`);
});

test('renderLlmPrometheus exposes cost totals and per-provider/per-command breakdown', () => {
  resetMetrics();
  recordLlmCall({ tokens: 150, latencyMs: 10, error: false, provider: 'openai', model: 'gpt', command: 'consult', tokensIn: 100, tokensOut: 50 });
  const text = renderLlmPrometheus();
  assert.match(text, /wikiforge_llm_estimated_cost_usd_total /);
  assert.match(text, /wikiforge_llm_tokens_in_total 100/);
  assert.match(text, /wikiforge_llm_tokens_out_total 50/);
  assert.match(text, /wikiforge_llm_provider_calls_total\{provider="openai"\} 1/);
  assert.match(text, /wikiforge_llm_provider_estimated_cost_usd_total\{provider="openai"\}/);
  assert.match(text, /wikiforge_llm_command_calls_total\{command="consult"\} 1/);
  assert.match(text, /wikiforge_llm_command_estimated_cost_usd_total\{command="consult"\}/);
});

class FakeLlm implements LlmClient {
  calls = 0;
  async complete(_params: LlmCompletionParams): Promise<string> { this.calls += 1; return 'ok'; }
  async completeStream(_params: LlmCompletionParams, onChunk: (c: string) => void): Promise<string> { this.calls += 1; onChunk('ok'); return 'ok'; }
}

test('InstrumentedLlmClient records estimated cost + in/out tokens without leaking prompts', async (t) => {
  resetMetrics();
  const dir = await mkdtemp(path.join(tmpdir(), 'wiki-forge-llmcost-'));
  t.after(async () => { await rm(dir, { recursive: true, force: true }); });
  const inner = new FakeLlm();
  const logs: Array<{ msg: string; fields: Record<string, unknown> }> = [];
  const logger = {
    debug: () => {},
    info: (msg: string, fields?: Record<string, unknown>) => { logs.push({ msg, fields: fields ?? {} }); },
    warn: () => {},
    error: (msg: string, fields?: Record<string, unknown>) => { logs.push({ msg, fields: fields ?? {} }); },
  };
  const client = new InstrumentedLlmClient(inner, 'openai', 'gpt', { dailyTokenLimit: 0, softTokenLimit: 0, hardTokenLimit: 0 }, dir, logger);

  const secret = 'SECRET-PROMPT-CONTENT-12345';
  await client.complete({ systemPrompt: 'sys', userMessage: secret, command: 'consult' });
  await client.completeStream!({ systemPrompt: 'sys', userMessage: secret, command: 'note' }, () => {});

  assert.equal(llmMetrics.calls, 2);
  assert.ok(llmMetrics.tokensIn > 0);
  assert.ok(llmMetrics.tokensOut > 0);
  assert.ok(llmMetrics.estimatedCostUsd > 0);
  assert.ok(llmMetrics.byProvider['openai'].estimatedCostUsd > 0);
  assert.ok(llmMetrics.byCommand['consult'].estimatedCostUsd > 0);
  assert.ok(llmMetrics.byCommand['note'].estimatedCostUsd > 0);
  // No prompt/note content in logs.
  const serialized = JSON.stringify(logs);
  assert.ok(!serialized.includes(secret), `prompt content leaked into logs: ${serialized}`);
});

test('hard token limit blocks streaming calls too, before any provider call', async (t) => {
  resetMetrics();
  const dir = await mkdtemp(path.join(tmpdir(), 'wiki-forge-llmlimit-'));
  t.after(async () => { await rm(dir, { recursive: true, force: true }); });
  await writeFile(path.join(dir, 'llm-usage.json'), JSON.stringify({ date: today(), tokens: 1_000_000 }), 'utf-8');
  const inner = new FakeLlm();
  const client = new InstrumentedLlmClient(inner, 'openai', 'gpt', { dailyTokenLimit: 0, softTokenLimit: 0, hardTokenLimit: 100 }, dir);

  await assert.rejects(() => client.completeStream!({ systemPrompt: 's', userMessage: 'u' }, () => {}), LlmBudgetExceededError);
  await assert.rejects(() => client.complete({ systemPrompt: 's', userMessage: 'u' }), LlmBudgetExceededError);
  assert.equal(inner.calls, 0, 'no provider call may be made at/over the hard limit');
});
