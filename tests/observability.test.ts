import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as http from 'node:http';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { AgentServer } from '@backend/server/agentServer';
import { InstrumentedLlmClient } from '@backend/server/observability/llmClientWrapper';
import { LlmBudgetExceededError } from '@backend/server/observability/llmObservability';
import { clearRecordedSpans, listRecordedSpans } from '@backend/server/observability/telemetry';
import type { LlmClient } from '@backend/server/llmClient';
import type { WikiNote } from '@shared/domain/wiki';

const TRACE_ID = '11111111111111111111111111111111';
const TRACEPARENT = `00-${TRACE_ID}-2222222222222222-01`;

async function withHarness(fn: (baseUrl: string) => Promise<void>): Promise<void> {
  const tmpDir = await fs.mkdtemp(path.join(process.cwd(), 'tmp-observability-'));
  for (const dir of ['config', 'wiki', 'raw', 'output', '.wiki-forge']) {
    await fs.mkdir(path.join(tmpDir, dir), { recursive: true });
  }
  await fs.writeFile(
    path.join(tmpDir, 'config', 'config.toml'),
    '[enterprise]\nenable_rbac = false\n\n[agent.llm]\nprovider = "opencode"\nopencode_command = "__wikiforge_missing_llm__"\ntimeout_seconds = 1\n',
    'utf-8',
  );
  const previousEnv = process.env.NODE_ENV;
  const previousOtel = process.env.WIKIFORGE_OTEL_DISABLED;
  process.env.NODE_ENV = 'test';
  process.env.WIKIFORGE_OTEL_DISABLED = '1';
  const agentServer = new AgentServer(tmpDir);
  const server = http.createServer(async (req, res) => {
    if (!(await agentServer.handleRequest(req, res))) {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as { port: number };
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    process.env.NODE_ENV = previousEnv;
    if (previousOtel === undefined) delete process.env.WIKIFORGE_OTEL_DISABLED;
    else process.env.WIKIFORGE_OTEL_DISABLED = previousOtel;
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
}

describe('Fase 112 — tracing end-to-end e uso IA', () => {
  it('propaga il traceparent W3C e collega almeno cinque span', async () => {
    clearRecordedSpans();
    await withHarness(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/notes/research/deep-research?projectId=default`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', traceparent: TRACEPARENT, 'X-Project-Id': 'default' },
        body: JSON.stringify({ question: 'Come funziona il tracing?' }),
      });
      assert.ok(res.status === 200 || res.status === 500);
      assert.match(res.headers.get('traceparent') ?? '', new RegExp(`^00-${TRACE_ID}-[0-9a-f]{16}-01$`));

      const spans = listRecordedSpans(500).filter((span) => span.traceId === TRACE_ID);
      const names = spans.map((span) => span.name);
      assert.ok(spans.length >= 5, `expected at least 5 linked spans, got ${spans.length}: ${names.join(', ')}`);
      for (const expected of [
        'wikiforge.http.request',
        'wikiforge.bus.command',
        'research.deepResearch.plan',
        'research.deepResearch.retrieve',
        'research.deepResearch.synthesize',
        'research.deepResearch.persist',
      ]) {
        assert.ok(names.includes(expected), `missing span ${expected}: ${names.join(', ')}`);
      }

      const usage = await fetch(`${baseUrl}/api/observability/usage?projectId=default&traceId=${TRACE_ID}`, {
        headers: { 'X-Project-Id': 'default' },
      });
      assert.equal(usage.status, 200);
      const body = await usage.json() as { success: boolean; spans: Array<{ traceId: string }> };
      assert.equal(body.success, true);
      assert.ok(body.spans.length >= 5);
      assert.ok(body.spans.every((span) => span.traceId === TRACE_ID));
    });
  });

  it('non registra prompt o contenuti delle note nei log e negli attributi LLM', async () => {
    clearRecordedSpans();
    const lines: string[] = [];
    const secret = 'PROMPT-SEGRETO-DA-NON-LOGGARE';
    const inner: LlmClient = {
      complete: async () => `risposta con ${secret}`,
    };
    const client = new InstrumentedLlmClient(
      inner,
      'local',
      'test-model',
      { dailyTokenLimit: 0, softTokenLimit: 0, hardTokenLimit: 0 },
      path.join(process.cwd(), 'tmp-observability-state'),
      {
        debug: (message, fields) => lines.push(JSON.stringify({ message, ...fields })),
        info: (message, fields) => lines.push(JSON.stringify({ message, ...fields })),
        warn: (message, fields) => lines.push(JSON.stringify({ message, ...fields })),
        error: (message, fields) => lines.push(JSON.stringify({ message, ...fields })),
      },
    );

    await client.complete({
      systemPrompt: `system ${secret}`,
      userMessage: `user ${secret}`,
      contextNotes: [{ content: secret } as WikiNote],
      command: 'test.llm',
    });

    const serializedLogs = lines.join('\n');
    assert.ok(lines.length > 0);
    assert.ok(!serializedLogs.includes(secret), 'LLM logs must not contain prompt or note content');
    const serializedSpans = JSON.stringify(listRecordedSpans(50));
    assert.ok(!serializedSpans.includes(secret), 'span attributes must not contain prompt or note content');
  });
});

describe('streaming hard token limit', () => {
  it('throws before contacting provider when hard limit exceeded', async () => {
    const tmpDir = await fs.mkdtemp(path.join(process.cwd(), 'tmp-stream-'));
    const stateDir = path.join(tmpDir, 'state');
    await fs.mkdir(stateDir, { recursive: true });
    await fs.writeFile(path.join(stateDir, 'llm-usage.json'), JSON.stringify({ date: new Date().toISOString().slice(0, 10), tokens: 1000 }), 'utf-8');

    let called = false;
    const inner: LlmClient = {
      complete: async () => 'x',
      completeStream: async (_p, onChunk) => { called = true; onChunk('x'); return 'x'; },
    };
    const client = new InstrumentedLlmClient(
      inner,
      'local',
      'test-model',
      { dailyTokenLimit: 0, softTokenLimit: 0, hardTokenLimit: 1001 },
      stateDir,
    );

    await assert.rejects(
      () => client.completeStream({ systemPrompt: 'a'.repeat(100), userMessage: 'b'.repeat(100) }, () => {}),
      (err: unknown) => err instanceof LlmBudgetExceededError,
    );
    assert.equal(called, false);
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('does not leak prompt content in streaming logs', async () => {
    const tmpDir = await fs.mkdtemp(path.join(process.cwd(), 'tmp-stream-log-'));
    const stateDir = path.join(tmpDir, 'state');
    await fs.mkdir(stateDir, { recursive: true });
    const lines: string[] = [];
    const secret = 'PROMPT-SEGRETO-STREAM';
    const inner: LlmClient = {
      complete: async () => 'ok',
      completeStream: async (_p, onChunk) => { onChunk('ok'); return 'ok'; },
    };
    const client = new InstrumentedLlmClient(
      inner,
      'local',
      'test-model',
      { dailyTokenLimit: 0, softTokenLimit: 0, hardTokenLimit: 0 },
      stateDir,
      {
        debug: (m, f) => lines.push(JSON.stringify({ m, ...f })),
        info: (m, f) => lines.push(JSON.stringify({ m, ...f })),
        warn: (m, f) => lines.push(JSON.stringify({ m, ...f })),
        error: (m, f) => lines.push(JSON.stringify({ m, ...f })),
      },
    );
    await client.completeStream({ systemPrompt: `system ${secret}`, userMessage: `user ${secret}` }, () => {});
    const serialized = lines.join('\n');
    assert.ok(!serialized.includes(secret));
    await fs.rm(tmpDir, { recursive: true, force: true });
  });
});
