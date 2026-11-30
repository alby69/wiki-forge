import { AsyncLocalStorage } from 'node:async_hooks';
import { randomBytes } from 'node:crypto';

export interface RequestContext {
  correlationId: string;
  traceId?: string;
  spanId?: string;
  parentSpanId?: string;
  traceFlags?: string;
  traceparent?: string;
}

export interface ParsedTraceparent {
  traceId: string;
  parentSpanId: string;
  traceFlags: string;
}

const storage = new AsyncLocalStorage<RequestContext>();
const TRACEPARENT_RE = /^([0-9a-f]{2})-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})(?:-.*)?$/i;

function isZeroHex(value: string): boolean {
  return /^0+$/.test(value);
}

export function parseTraceparent(value: string | undefined): ParsedTraceparent | undefined {
  if (!value) return undefined;
  const match = TRACEPARENT_RE.exec(value.trim());
  if (!match || match[1] !== '00') return undefined;
  if (isZeroHex(match[2]) || isZeroHex(match[3])) return undefined;
  return {
    traceId: match[2].toLowerCase(),
    parentSpanId: match[3].toLowerCase(),
    traceFlags: match[4].toLowerCase(),
  };
}

export function newTraceIds(): { traceId: string; spanId: string } {
  return {
    traceId: randomBytes(16).toString('hex'),
    spanId: randomBytes(8).toString('hex'),
  };
}

export function formatTraceparent(traceId: string, spanId: string, traceFlags = '01'): string {
  return `00-${traceId}-${spanId}-${traceFlags}`;
}

export function runWithRequestContext<T>(context: RequestContext, fn: () => T): T {
  return storage.run(context, fn);
}

export function currentRequestContext(): RequestContext | undefined {
  return storage.getStore();
}
