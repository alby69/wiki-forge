import type { LlmClient, LlmCompletionParams } from '../llmClient';
import { currentRequestContext } from './context';
import {
  LlmBudgetExceededError,
  type LlmBudgetConfig,
  readLlmUsage,
  writeLlmUsage,
  estimateTokens,
  recordLlmCall,
} from './llmObservability';
import { createLogger, type StructuredLogger } from './logger';
import { withSpan } from './telemetry';

export class InstrumentedLlmClient implements LlmClient {
  constructor(
    private readonly inner: LlmClient,
    private readonly provider: string,
    private readonly model: string,
    private readonly budget: LlmBudgetConfig,
    private readonly stateDir: string,
    private readonly logger: StructuredLogger = createLogger('llm'),
  ) {}

  private traceAttributes(params: LlmCompletionParams): Record<string, string> {
    return {
      'llm.provider': this.provider,
      'llm.model': this.model,
      'llm.command': params.command ?? 'unknown',
      'wikiforge.correlation_id': params.correlationId ?? currentRequestContext()?.correlationId ?? 'unknown',
    };
  }

  async complete(params: LlmCompletionParams): Promise<string> {
    const start = Date.now();
    const promptText = `${params.systemPrompt}\n${params.userMessage}\n${(params.contextNotes ?? []).map(n => n.content).join('\n')}`;
    const estimated = estimateTokens(promptText);
    return withSpan('wikiforge.llm.complete', this.traceAttributes(params), async (span) => {
      if (this.budget.hardTokenLimit > 0) {
        const usage = await readLlmUsage(this.stateDir);
        if (usage.tokens + estimated > this.budget.hardTokenLimit) {
          span.recordException('llm-budget-exceeded');
          throw new LlmBudgetExceededError(
            `LLM daily hard limit exceeded (${usage.tokens}/${this.budget.hardTokenLimit} tokens)`,
          );
        }
        if (this.budget.softTokenLimit > 0 && usage.tokens + estimated > this.budget.softTokenLimit) {
          this.logger.warn('llm.soft_budget_exceeded', {
            tokens: usage.tokens + estimated,
            limit: this.budget.softTokenLimit,
          });
        }
      }

      try {
        const result = await this.inner.complete(params);
        const totalTokens = estimated + estimateTokens(result);
        recordLlmCall({ tokens: totalTokens, latencyMs: Date.now() - start, error: false, provider: this.provider, model: this.model, command: params.command ?? 'unknown', tokensIn: estimated, tokensOut: estimateTokens(result) });
        if (this.budget.hardTokenLimit > 0) {
          const usage = await readLlmUsage(this.stateDir);
          await writeLlmUsage(this.stateDir, { date: usage.date, tokens: usage.tokens + totalTokens });
        }
        span.setAttribute('llm.tokens', totalTokens);
        span.setAttribute('llm.outcome', 'ok');
        this.logger.info('llm.call', {
          provider: this.provider,
          model: this.model,
          command: params.command ?? 'unknown',
          tokens: totalTokens,
          latencyMs: Date.now() - start,
          outcome: 'ok',
        });
        return result;
      } catch (err) {
        recordLlmCall({ tokens: estimated, latencyMs: Date.now() - start, error: true, provider: this.provider, model: this.model, command: params.command ?? 'unknown', tokensIn: estimated, tokensOut: 0 });
        span.recordException(err);
        span.setAttribute('llm.tokens', estimated);
        span.setAttribute('llm.outcome', 'error');
        this.logger.error('llm.call', {
          provider: this.provider,
          model: this.model,
          command: params.command ?? 'unknown',
          tokens: estimated,
          latencyMs: Date.now() - start,
          outcome: 'error',
        });
        throw err;
      }
    });
  }

  async completeStream(params: LlmCompletionParams, onChunk: (chunk: string) => void): Promise<string> {
    if (!this.inner.completeStream) return this.complete(params);
    const start = Date.now();
    const promptText = `${params.systemPrompt}\\n${params.userMessage}\\n${(params.contextNotes ?? []).map(n => n.content).join('\\n')}`;
    const estimated = estimateTokens(promptText);
    return withSpan('wikiforge.llm.complete_stream', this.traceAttributes(params), async (span) => {
      if (this.budget.hardTokenLimit > 0) {
        const usage = await readLlmUsage(this.stateDir);
        if (usage.tokens + estimated > this.budget.hardTokenLimit) {
          span.recordException('llm-budget-exceeded');
          throw new LlmBudgetExceededError(
            `LLM daily hard limit exceeded (${usage.tokens}/${this.budget.hardTokenLimit} tokens)`,
          );
        }
        if (this.budget.softTokenLimit > 0 && usage.tokens + estimated > this.budget.softTokenLimit) {
          this.logger.warn('llm.soft_budget_exceeded', {
            tokens: usage.tokens + estimated,
            limit: this.budget.softTokenLimit,
          });
        }
      }

      try {
        const result = await this.inner.completeStream!(params, onChunk);
        const totalTokens = estimated + estimateTokens(result);
        recordLlmCall({ tokens: totalTokens, latencyMs: Date.now() - start, error: false, provider: this.provider, model: this.model, command: params.command ?? 'unknown', tokensIn: estimated, tokensOut: estimateTokens(result) });
        if (this.budget.hardTokenLimit > 0) {
          const usage = await readLlmUsage(this.stateDir);
          await writeLlmUsage(this.stateDir, { date: usage.date, tokens: usage.tokens + totalTokens });
        }
        span.setAttribute('llm.tokens', totalTokens);
        span.setAttribute('llm.outcome', 'ok');
        this.logger.info('llm.stream', {
          provider: this.provider,
          model: this.model,
          command: params.command ?? 'unknown',
          tokens: totalTokens,
          latencyMs: Date.now() - start,
          outcome: 'ok',
        });
        return result;
      } catch (err) {
        recordLlmCall({ tokens: estimated, latencyMs: Date.now() - start, error: true, provider: this.provider, model: this.model, command: params.command ?? 'unknown', tokensIn: estimated, tokensOut: 0 });
        span.recordException(err);
        span.setAttribute('llm.tokens', estimated);
        span.setAttribute('llm.outcome', 'error');
        this.logger.error('llm.stream', {
          provider: this.provider,
          model: this.model,
          command: params.command ?? 'unknown',
          tokens: estimated,
          latencyMs: Date.now() - start,
          outcome: 'error',
        });
        throw err;
      }
    });
  }
}
