import * as path from 'node:path';
import { json, type ApiResult } from '../api/http';
import type { CommandContext, DomainModule, MessageBus } from '../bus/messageBus';
import { readLlmUsage, llmMetrics } from '../observability/llmObservability';
import { getTelemetry, listRecordedSpans } from '../observability/telemetry';

type Payload = Record<string, unknown>;
type ResolveProjectRoot = (projectId: string) => Promise<string>;

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
}

function asLimit(value: unknown): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return 100;
  return Math.min(500, Math.floor(parsed));
}

export class ObservabilityModule implements DomainModule {
  readonly name = 'observability';

  constructor(private readonly resolveRoot: ResolveProjectRoot) {}

  register(bus: MessageBus): void {
    bus.register<Payload>('observability.usage', (payload, context) => this.usage(payload, context));
  }

  private async usage(payload: Payload, context: CommandContext): Promise<ApiResult> {
    try {
      const root = await this.resolveRoot(context.projectId);
      const daily = await readLlmUsage(path.join(root, '.wiki-forge'));
      const traceId = asString(payload.traceId);
      const limit = asLimit(payload.limit);
      const spans = listRecordedSpans(limit).filter((span) => !traceId || span.traceId === traceId);
       return json({
         success: true,
         provider: getTelemetry().provider,
         llm: {
           calls: llmMetrics.calls,
           tokens: llmMetrics.tokens,
           errors: llmMetrics.errors,
           latencyMs: llmMetrics.latencyMs,
           tokensIn: llmMetrics.tokensIn,
           tokensOut: llmMetrics.tokensOut,
           estimatedCostUsd: llmMetrics.estimatedCostUsd,
           byProvider: llmMetrics.byProvider,
           byCommand: llmMetrics.byCommand,
         },
         daily,
         spans,
       });
    } catch (err) {
      return { ...json({ success: false, error: String(err) }), status: 500 };
    }
  }
}

export function createObservabilityModule(resolveRoot: ResolveProjectRoot): ObservabilityModule {
  return new ObservabilityModule(resolveRoot);
}
