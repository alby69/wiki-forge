import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { recordHttpRequest } from './metrics';

export class LlmBudgetExceededError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LlmBudgetExceededError';
  }
}

export interface LlmBudgetConfig {
  dailyTokenLimit: number;
  softTokenLimit: number;
  hardTokenLimit: number;
}

export interface LlmUsageState {
  date: string;
  tokens: number;
}

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function readLlmUsage(stateDir: string): Promise<LlmUsageState> {
  const file = path.join(stateDir, 'llm-usage.json');
  try {
    const raw = await fs.readFile(file, 'utf-8');
    const parsed = JSON.parse(raw) as LlmUsageState;
    if (parsed.date !== todayUtc()) return { date: todayUtc(), tokens: 0 };
    return parsed;
  } catch {
    return { date: todayUtc(), tokens: 0 };
  }
}

export async function writeLlmUsage(stateDir: string, usage: LlmUsageState): Promise<void> {
  const file = path.join(stateDir, 'llm-usage.json');
  await fs.mkdir(stateDir, { recursive: true });
  await fs.writeFile(file, JSON.stringify(usage, null, 2), 'utf-8');
}

export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

export interface LlmMetricsBreakdown {
  calls: number;
  tokens: number;
  tokensIn: number;
  tokensOut: number;
  errors: number;
  latencyMs: number;
  /** Estimated USD cost (provider pricing table; never a billed amount). */
  estimatedCostUsd: number;
}

export const llmMetrics = {
  calls: 0,
  tokens: 0,
  tokensIn: 0,
  tokensOut: 0,
  errors: 0,
  latencyMs: 0,
  estimatedCostUsd: 0,
  byProvider: {} as Record<string, LlmMetricsBreakdown>,
  byCommand: {} as Record<string, LlmMetricsBreakdown>,
};

function ensureBreakdown(map: Record<string, LlmMetricsBreakdown>, key: string): LlmMetricsBreakdown {
  if (!map[key]) map[key] = { calls: 0, tokens: 0, tokensIn: 0, tokensOut: 0, errors: 0, latencyMs: 0, estimatedCostUsd: 0 };
  return map[key];
}

/** Per-provider token pricing in USD per 1k tokens. Estimates only. */
export interface TokenPricing { inputPer1k: number; outputPer1k: number; }

const DEFAULT_PRICING: TokenPricing = { inputPer1k: 0.000003, outputPer1k: 0.000006 };

// Conservative public list prices (USD/1k tokens); unknown providers fall back
// to DEFAULT_PRICING. Local/offline providers are free. Overrides can be set
// with WIKIFORGE_LLM_PRICING_JSON = {"provider":{"inputPer1k":x,"outputPer1k":y}}.
const PROVIDER_PRICING: Record<string, TokenPricing> = {
  openai: { inputPer1k: 0.00025, outputPer1k: 0.001 },
  anthropic: { inputPer1k: 0.0003, outputPer1k: 0.0015 },
  gemini: { inputPer1k: 0.000125, outputPer1k: 0.0005 },
  google: { inputPer1k: 0.000125, outputPer1k: 0.0005 },
  opencode: { inputPer1k: 0.0003, outputPer1k: 0.0015 },
  local: { inputPer1k: 0, outputPer1k: 0 },
  ollama: { inputPer1k: 0, outputPer1k: 0 },
  mock: { inputPer1k: 0, outputPer1k: 0 },
  'process:kernel': { inputPer1k: 0, outputPer1k: 0 },
};

let cachedOverrides: Record<string, TokenPricing> | undefined;

function pricingOverrides(): Record<string, TokenPricing> {
  if (cachedOverrides) return cachedOverrides;
  cachedOverrides = {};
  const raw = process.env.WIKIFORGE_LLM_PRICING_JSON;
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Record<string, Partial<TokenPricing>>;
      for (const [key, value] of Object.entries(parsed)) {
        if (value && typeof value.inputPer1k === 'number' && typeof value.outputPer1k === 'number') {
          cachedOverrides[key.toLowerCase()] = { inputPer1k: value.inputPer1k, outputPer1k: value.outputPer1k };
        }
      }
    } catch { /* ignore malformed override */ }
  }
  return cachedOverrides;
}

export function pricingFor(provider?: string, _model?: string): TokenPricing {
  const key = (provider || 'unknown').toLowerCase();
  const overrides = pricingOverrides();
  if (overrides[key]) return overrides[key];
  if (key.startsWith('local') || key.startsWith('ollama')) return { inputPer1k: 0, outputPer1k: 0 };
  return PROVIDER_PRICING[key] ?? DEFAULT_PRICING;
}

/** Estimated USD cost for a call. Never a billed amount; local providers are 0. */
export function estimateCostUsd(provider: string | undefined, model: string | undefined, tokensIn: number, tokensOut: number): number {
  const pricing = pricingFor(provider, model);
  const cost = (tokensIn / 1000) * pricing.inputPer1k + (tokensOut / 1000) * pricing.outputPer1k;
  return Math.round(cost * 1e9) / 1e9;
}

export function recordLlmCall(metric: {
  tokens: number;
  latencyMs: number;
  error: boolean;
  provider?: string;
  model?: string;
  command?: string;
  tokensIn?: number;
  tokensOut?: number;
}): void {
  const tokensIn = metric.tokensIn ?? metric.tokens;
  const tokensOut = metric.tokensOut ?? 0;
  const cost = estimateCostUsd(metric.provider, metric.model, tokensIn, tokensOut);

  llmMetrics.calls += 1;
  llmMetrics.tokens += metric.tokens;
  llmMetrics.tokensIn += tokensIn;
  llmMetrics.tokensOut += tokensOut;
  llmMetrics.latencyMs += metric.latencyMs;
  llmMetrics.estimatedCostUsd = Math.round((llmMetrics.estimatedCostUsd + cost) * 1e9) / 1e9;
  if (metric.error) llmMetrics.errors += 1;

  const provider = metric.provider || 'unknown';
  const command = metric.command || 'unknown';
  const providerBucket = ensureBreakdown(llmMetrics.byProvider, provider);
  providerBucket.calls += 1;
  providerBucket.tokens += metric.tokens;
  providerBucket.tokensIn += tokensIn;
  providerBucket.tokensOut += tokensOut;
  providerBucket.latencyMs += metric.latencyMs;
  providerBucket.estimatedCostUsd = Math.round((providerBucket.estimatedCostUsd + cost) * 1e9) / 1e9;
  if (metric.error) providerBucket.errors += 1;

  const commandBucket = ensureBreakdown(llmMetrics.byCommand, command);
  commandBucket.calls += 1;
  commandBucket.tokens += metric.tokens;
  commandBucket.tokensIn += tokensIn;
  commandBucket.tokensOut += tokensOut;
  commandBucket.latencyMs += metric.latencyMs;
  commandBucket.estimatedCostUsd = Math.round((commandBucket.estimatedCostUsd + cost) * 1e9) / 1e9;
  if (metric.error) commandBucket.errors += 1;
}

function prometheusLabel(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ');
}

function prometheusBreakdown(kind: 'provider' | 'command', map: Record<string, LlmMetricsBreakdown>): string[] {
  const out: string[] = [
    `# HELP wikiforge_llm_${kind}_calls_total LLM calls by ${kind}.`,
    `# TYPE wikiforge_llm_${kind}_calls_total counter`,
    `# HELP wikiforge_llm_${kind}_tokens_total Estimated LLM tokens by ${kind}.`,
    `# TYPE wikiforge_llm_${kind}_tokens_total counter`,
    `# HELP wikiforge_llm_${kind}_estimated_cost_usd_total Estimated LLM cost in USD by ${kind}.`,
    `# TYPE wikiforge_llm_${kind}_estimated_cost_usd_total counter`,
  ];
  for (const [key, bucket] of Object.entries(map)) {
    const label = `${kind}="${prometheusLabel(key)}"`;
    out.push(`wikiforge_llm_${kind}_calls_total{${label}} ${bucket.calls}`);
    out.push(`wikiforge_llm_${kind}_tokens_total{${label}} ${bucket.tokens}`);
    out.push(`wikiforge_llm_${kind}_estimated_cost_usd_total{${label}} ${bucket.estimatedCostUsd}`);
  }
  return out;
}

export function renderLlmPrometheus(): string {
  return [
    '# HELP wikiforge_llm_calls_total Total LLM calls.',
    '# TYPE wikiforge_llm_calls_total counter',
    `wikiforge_llm_calls_total ${llmMetrics.calls}`,
    '# HELP wikiforge_llm_tokens_total Estimated LLM tokens consumed.',
    '# TYPE wikiforge_llm_tokens_total counter',
    `wikiforge_llm_tokens_total ${llmMetrics.tokens}`,
    '# HELP wikiforge_llm_latency_ms_total Total LLM latency in milliseconds.',
    '# TYPE wikiforge_llm_latency_ms_total counter',
    `wikiforge_llm_latency_ms_total ${llmMetrics.latencyMs}`,
    '# HELP wikiforge_llm_errors_total Total LLM call errors.',
    '# TYPE wikiforge_llm_errors_total counter',
    `wikiforge_llm_errors_total ${llmMetrics.errors}`,
    '# HELP wikiforge_llm_tokens_in_total Estimated LLM input tokens.',
    '# TYPE wikiforge_llm_tokens_in_total counter',
    `wikiforge_llm_tokens_in_total ${llmMetrics.tokensIn}`,
    '# HELP wikiforge_llm_tokens_out_total Estimated LLM output tokens.',
    '# TYPE wikiforge_llm_tokens_out_total counter',
    `wikiforge_llm_tokens_out_total ${llmMetrics.tokensOut}`,
    '# HELP wikiforge_llm_estimated_cost_usd_total Estimated LLM cost in USD.',
    '# TYPE wikiforge_llm_estimated_cost_usd_total counter',
    `wikiforge_llm_estimated_cost_usd_total ${llmMetrics.estimatedCostUsd}`,
    ...prometheusBreakdown('provider', llmMetrics.byProvider),
    ...prometheusBreakdown('command', llmMetrics.byCommand),
    '',
  ].join('\n');
}
