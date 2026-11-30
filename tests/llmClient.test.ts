import test from 'node:test';
import assert from 'node:assert/strict';
import * as path from 'node:path';
import * as fs from 'node:fs/promises';
import { AgentServer } from '@backend/server/agentServer';
import {
  LlmClient,
  LlmCompletionParams,
  LlmClientFactory,
  LlamaCppClient,
  ensureOpenCodeConfigured,
  extractResponseText,
  parseConfigToml,
  resolveOpenCodeCommand,
} from '@backend/server/llmClient';

class MockLlmClient implements LlmClient {
  public lastParams?: LlmCompletionParams;
  public mockResponse: string;

  constructor(mockResponse: string = 'Synthesized answer from Mock LLM') {
    this.mockResponse = mockResponse;
  }

  public async complete(params: LlmCompletionParams): Promise<string> {
    this.lastParams = params;
    return this.mockResponse;
  }
}

test('LLM Client & AgentServer Multi-Provider Integration Test Suite', async t => {
  const tmpDir = path.join(process.cwd(), 'tests', 'tmp-llm-' + Date.now());
  const wikiDir = path.join(tmpDir, 'wiki');

  await fs.mkdir(wikiDir, { recursive: true });
  await fs.writeFile(
    path.join(wikiDir, 'graeber-debt.md'),
    `---
title: Graeber on Debt
tags: [anthropology, economics]
---
# Graeber on Debt

David Graeber criticizes the myth of barter in modern economics.
`,
    'utf-8'
  );

  const mockClient = new MockLlmClient('### 💡 Synthesized Graeber Answer\n\nGraeber shows that debt and credit preceded barter in historical societies.');
  const agentServer = new AgentServer(tmpDir, mockClient);

  t.after(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  await t.test('parseConfigToml parses agent.llm section correctly', () => {
    const sampleToml = `
[project]
title = "Test KB"
context = "Test context"

[agent.llm]
provider = "anthropic"
api_key_env = "CUSTOM_API_KEY"
model = "claude-3-5-sonnet"
max_tokens = 2048
timeout_seconds = 30
`;
    const parsed = parseConfigToml(sampleToml);
    assert.equal(parsed.projectTitle, 'Test KB');
    assert.equal(parsed.projectContext, 'Test context');
    assert.equal(parsed.agentLlmConfig.provider, 'anthropic');
    assert.equal(parsed.agentLlmConfig.api_key_env, 'CUSTOM_API_KEY');
    assert.equal(parsed.agentLlmConfig.model, 'claude-3-5-sonnet');
    assert.equal(parsed.agentLlmConfig.max_tokens, 2048);
    assert.equal(parsed.agentLlmConfig.timeout_seconds, 30);
  });

  await t.test('AgentServer routes user query through LlmClient and includes context notes', async () => {
    const response = await agentServer.processChatCommand({
      message: 'What is Graeber theory on debt?',
    });

    assert.ok(response.includes('Synthesized Graeber Answer'));
    assert.ok(mockClient.lastParams);
    assert.equal(mockClient.lastParams.userMessage, 'What is Graeber theory on debt?');
    assert.ok((mockClient.lastParams.contextNotes?.length ?? 0) > 0);
    assert.equal(mockClient.lastParams.contextNotes?.[0].id, 'graeber-debt');
  });

  await t.test('LlmClientFactory creates client based on provider type', () => {
    const anthropicClient = LlmClientFactory.createClient({ provider: 'anthropic' });
    assert.ok(anthropicClient);

    const ollamaClient = LlmClientFactory.createClient({ provider: 'ollama' });
    assert.ok(ollamaClient);

    const opencodeClient = LlmClientFactory.createClient({ provider: 'opencode' });
    assert.ok(opencodeClient);

    const localClient = LlmClientFactory.createClient({ provider: 'local' });
    assert.ok(localClient instanceof LlamaCppClient);
  });

  await t.test('parseConfigToml defaults to valid opencode args when omitted', () => {
    const parsed = parseConfigToml('[agent.llm]\nprovider = "opencode"\n');
    assert.equal(parsed.agentLlmConfig.provider, 'opencode');
    assert.deepEqual(parsed.agentLlmConfig.opencode_args, ['run', '--format', 'json']);
  });

  await t.test('parseConfigToml honours WIKIFORGE_LLM_PROVIDER override', () => {
    process.env.WIKIFORGE_LLM_PROVIDER = 'opencode';
    try {
      const parsed = parseConfigToml('[agent.llm]\nprovider = "local"\n');
      assert.equal(parsed.agentLlmConfig.provider, 'opencode');
    } finally {
      delete process.env.WIKIFORGE_LLM_PROVIDER;
    }
  });

  await t.test('parseConfigToml reads llm.local CPU settings', () => {
    const parsed = parseConfigToml(`
[llm.local]
enabled = true
model_path = "./models/test.gguf"
n_ctx = 4096
n_threads = 4
n_batch = 256
n_gpu_layers = 0
temperature = 0.2
`);
    assert.equal(parsed.agentLlmConfig.local_enabled, true);
    assert.equal(parsed.agentLlmConfig.local_model_path, './models/test.gguf');
    assert.equal(parsed.agentLlmConfig.local_n_ctx, 4096);
    assert.equal(parsed.agentLlmConfig.local_n_threads, 4);
    assert.equal(parsed.agentLlmConfig.local_n_batch, 256);
    assert.equal(parsed.agentLlmConfig.local_temperature, 0.2);
  });

  await t.test('extractResponseText parses opencode JSON event stream', () => {
    const jsonStream = [
      '{"type":"step_start","part":{"type":"step-start"}}',
      '{"type":"text","part":{"type":"text","text":"First part."}}',
      '{"type":"text","part":{"type":"text","text":"Second part."}}',
      '{"type":"step_finish","part":{"type":"step-finish"}}',
    ].join('\n');

    assert.equal(extractResponseText(jsonStream), 'First part.\nSecond part.');
    assert.equal(extractResponseText('plain text output'), null);
  });

  await t.test('ensureOpenCodeConfigured leaves non-opencode config untouched', async () => {
    const configPath = path.join(tmpDir, 'anthropic.toml');
    const content = '[agent.llm]\nprovider = "anthropic"\napi_key_env = "X"\n';
    await fs.writeFile(configPath, content, 'utf-8');

    const result = await ensureOpenCodeConfigured(configPath);
    assert.equal(result, null);
    assert.equal(await fs.readFile(configPath, 'utf-8'), content);
  });

  await t.test('ensureOpenCodeConfigured resolves and persists a valid opencode path', async () => {
    const resolved = await resolveOpenCodeCommand();
    if (!resolved) {
      t.skip('opencode CLI not installed on this machine');
      return;
    }

    const configPath = path.join(tmpDir, 'opencode.toml');
    const content = '[agent.llm]\nprovider = "opencode"\nopencode_command = ""\n';
    await fs.writeFile(configPath, content, 'utf-8');

    const result = await ensureOpenCodeConfigured(configPath);
    assert.equal(result, resolved);
    const updated = await fs.readFile(configPath, 'utf-8');
    assert.ok(updated.includes(`opencode_command = "${resolved}"`));
  });
});

test('createFromTomlFile fails closed for a provider blocked in airgapped mode', async t => {
  const previousMode = process.env.WIKI_FORGE_PRIVACY_MODE;
  process.env.WIKI_FORGE_PRIVACY_MODE = 'airgapped';
  t.after(() => {
    if (previousMode === undefined) delete process.env.WIKI_FORGE_PRIVACY_MODE;
    else process.env.WIKI_FORGE_PRIVACY_MODE = previousMode;
  });

  const tmpDir = path.join(process.cwd(), 'tests', 'tmp-llm-failclosed-' + Date.now());
  await fs.mkdir(tmpDir, { recursive: true });
  t.after(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  const configPath = path.join(tmpDir, 'config.toml');
  await fs.writeFile(configPath, '[agent.llm]\nprovider = "opencode"\n', 'utf-8');
  await assert.rejects(
    () => LlmClientFactory.createFromTomlFile(configPath),
    /disabled in airgapped mode/,
  );
});
