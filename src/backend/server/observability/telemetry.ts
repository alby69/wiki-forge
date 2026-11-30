import { createRequire } from 'node:module';
import {
  currentRequestContext,
  formatTraceparent,
  newTraceIds,
  runWithRequestContext,
} from './context';

export type SpanAttributeValue = string | number | boolean;
export type SpanAttributes = Record<string, SpanAttributeValue>;

export interface Span {
  setAttribute(key: string, value: SpanAttributeValue): void;
  setAttributes(attributes: SpanAttributes): void;
  addEvent(name: string, attributes?: SpanAttributes): void;
  recordException(error: unknown): void;
  end(endTime?: number): void;
}

export interface SpanOptions {
  attributes?: SpanAttributes;
}

export interface Tracer {
  startActiveSpan<T>(name: string, fn: (span: Span) => T): T;
  startActiveSpan<T>(name: string, options: SpanOptions, fn: (span: Span) => T): T;
}

export interface TraceApi {
  getTracer(name: string, version?: string): Tracer;
}

export interface Telemetry {
  trace: TraceApi;
  provider: 'opentelemetry' | 'local';
}

export interface RecordedSpan {
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  name: string;
  startTime: string;
  endTime: string;
  durationMs: number;
  attributes: SpanAttributes;
  status: 'ok' | 'error';
  events: Array<{ name: string; attributes?: SpanAttributes }>;
}

const MAX_RECORDED_SPANS = 2000;
const recordedSpans: RecordedSpan[] = [];

export function listRecordedSpans(limit = 200): RecordedSpan[] {
  return recordedSpans.slice(-Math.max(1, limit));
}

export function clearRecordedSpans(): void {
  recordedSpans.length = 0;
}

function recordSpan(span: RecordedSpan): void {
  recordedSpans.push(span);
  if (recordedSpans.length > MAX_RECORDED_SPANS) {
    recordedSpans.splice(0, recordedSpans.length - MAX_RECORDED_SPANS);
  }
}

class LocalSpan implements Span {
  private readonly attributes: SpanAttributes;
  private readonly events: Array<{ name: string; attributes?: SpanAttributes }> = [];
  private readonly startedAt = new Date();
  private readonly startedMs = Date.now();
  private status: 'ok' | 'error' = 'ok';
  private ended = false;

  constructor(
    private readonly name: string,
    private readonly traceId: string,
    private readonly spanId: string,
    private readonly parentSpanId: string | undefined,
    attributes: SpanAttributes = {},
  ) {
    this.attributes = { ...attributes };
  }

  setAttribute(key: string, value: SpanAttributeValue): void {
    this.attributes[key] = value;
  }

  setAttributes(attributes: SpanAttributes): void {
    Object.assign(this.attributes, attributes);
  }

  addEvent(name: string, attributes?: SpanAttributes): void {
    this.events.push({ name, ...(attributes ? { attributes: { ...attributes } } : {}) });
  }

  recordException(_error: unknown): void {
    this.status = 'error';
  }

  end(_endTime?: number): void {
    if (this.ended) return;
    this.ended = true;
    const endedAt = new Date();
    recordSpan({
      traceId: this.traceId,
      spanId: this.spanId,
      ...(this.parentSpanId ? { parentSpanId: this.parentSpanId } : {}),
      name: this.name,
      startTime: this.startedAt.toISOString(),
      endTime: endedAt.toISOString(),
      durationMs: Math.max(0, Date.now() - this.startedMs),
      attributes: { ...this.attributes },
      status: this.status,
      events: this.events.map((event) => ({ ...event })),
    });
  }
}

class LocalTracer {
  public startActiveSpan<T>(
    name: string,
    optionsOrFn: SpanOptions | ((span: Span) => T),
    maybeFn?: (span: Span) => T,
  ): T {
    const fn = typeof optionsOrFn === 'function' ? optionsOrFn : maybeFn;
    if (!fn) throw new TypeError('startActiveSpan requires a callback');
    const parent = currentRequestContext();
    const traceId = parent?.traceId ?? newTraceIds().traceId;
    const parentSpanId = parent?.spanId;
    const { spanId } = newTraceIds();
    const attributes = typeof optionsOrFn === 'function' ? {} : optionsOrFn.attributes ?? {};
    const span = new LocalSpan(name, traceId, spanId, parentSpanId, attributes);
    const traceFlags = parent?.traceFlags ?? '01';
    const childContext = {
      correlationId: parent?.correlationId ?? `trace-${traceId.slice(0, 8)}`,
      traceId,
      spanId,
      parentSpanId,
      traceFlags,
      traceparent: formatTraceparent(traceId, spanId, traceFlags),
    };
    try {
      const result = runWithRequestContext(childContext, () => fn(span));
      if (result && typeof (result as unknown as Promise<T>).finally === 'function') {
        return (result as unknown as Promise<T>).finally(() => span.end()) as T;
      }
      span.end();
      return result;
    } catch (error) {
      span.recordException(error);
      span.end();
      throw error;
    }
  }
}

export const localTrace: TraceApi = {
  getTracer(_name: string, _version?: string): Tracer {
    return new LocalTracer() as unknown as Tracer;
  },
};

export const trace: TraceApi = localTrace;

const nodeRequire = createRequire(import.meta.url);

function loadOpenTelemetry(env: NodeJS.ProcessEnv): TraceApi | undefined {
  if (env.WIKIFORGE_OTEL_DISABLED === '1') return undefined;
  const otlpConfigured = Boolean(env.OTEL_EXPORTER_OTLP_ENDPOINT || env.OTEL_EXPORTER_OTLP_TRACES_ENDPOINT);
  const exporterConfigured = (env.OTEL_TRACES_EXPORTER ?? '').toLowerCase() === 'otlp';
  if (!otlpConfigured && !exporterConfigured && env.WIKIFORGE_OTEL_ENABLED !== '1') return undefined;
  try {
    const api = nodeRequire('@opentelemetry/api') as { trace?: TraceApi };
    if (typeof api.trace?.getTracer === 'function') return api.trace;
  } catch {
    return undefined;
  }
  return undefined;
}

let cached: Telemetry | undefined;

export function createTelemetry(env: NodeJS.ProcessEnv = process.env): Telemetry {
  const external = loadOpenTelemetry(env);
  return external ? { trace: external, provider: 'opentelemetry' } : { trace: localTrace, provider: 'local' };
}

export function getTelemetry(): Telemetry {
  cached ??= createTelemetry();
  return cached;
}

export async function withSpan<T>(
  name: string,
  attributes: SpanAttributes,
  fn: (span: Span) => Promise<T> | T,
): Promise<T> {
  const tracer = getTelemetry().trace.getTracer('wikiforge.app', '1.0.0');
  return tracer.startActiveSpan<Promise<T>>(name, { attributes }, async (span) => {
    try {
      return await fn(span);
    } catch (error) {
      span.recordException(error);
      throw error;
    } finally {
      span.end();
    }
  });
}
