import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import type { WikiNote } from '@shared/domain/wiki';
import { parseLlamaFrames } from '@shared/api/pythonStream';
import { redactSecrets, wrapUntrusted } from '@shared/domain/contentSecurity';
import { buildAllowedEnv } from './process/scriptRunner';
import { buildSandboxInvocation, assertSandboxAvailable, type SandboxSpec } from './process/sandbox';
import { AIRGAPPED_CLOUD_PROVIDERS, parsePrivacyMode, type PrivacyMode } from '@shared/privacy/mode';
import { InstrumentedLlmClient } from './observability/llmClientWrapper';

export interface LlmConfig {
  provider: 'opencode' | 'anthropic' | 'openai_compatible' | 'ollama' | string;
  opencode_command?: string;
  opencode_args?: string[];
  api_base_url?: string;
  api_key_env?: string;
  model?: string;
  max_tokens?: number;
  timeout_seconds?: number;
  local_enabled?: boolean;
  local_model_path?: string;
  local_n_ctx?: number;
  local_n_threads?: number;
  local_n_batch?: number;
  local_temperature?: number;
  /** Phase 97 — daily token budget (0 disables). */
  dailyTokenLimit?: number;
  softTokenLimit?: number;
  hardTokenLimit?: number;
  privacyMode?: PrivacyMode;
}

export interface LlmCompletionParams {
  systemPrompt: string;
  userMessage: string;
  contextNotes?: WikiNote[];
  /** Phase 97 — optional observability context (no prompt content is logged). */
  command?: string;
  correlationId?: string;
}

export interface LlmClient {
  complete(params: LlmCompletionParams): Promise<string>;
  completeStream?(params: LlmCompletionParams, onChunk: (chunk: string) => void): Promise<string>;
}

export class OpenCodeCliClient implements LlmClient {
  private config: LlmConfig;

  constructor(config: LlmConfig) {
    this.config = config;
  }

  public complete(params: LlmCompletionParams): Promise<string> {
    return new Promise((resolve, reject) => {
      const command = this.config.opencode_command || 'opencode';
      const extraArgs = this.config.opencode_args || ['run', '--format', 'json'];
      const timeoutMs = (this.config.timeout_seconds || 60) * 1000;

      const promptText = buildFullPromptText(params);

      let child: ReturnType<typeof spawn>;
      try {
        child = spawn(command, extraArgs, {
          env: buildAllowedEnv(),
          stdio: ['pipe', 'pipe', 'pipe'],
        });
      } catch (err) {
        return reject(
          new Error(
            `OpenCode CLI not found or failed to spawn (${command}): ${String(err)}. Please install OpenCode CLI or change provider in config.toml.`
          )
        );
      }

      let stdout = '';
      let stderr = '';

      const timer = setTimeout(() => {
        child.kill('SIGTERM');
        reject(new Error(`OpenCode CLI process timed out after ${this.config.timeout_seconds || 60} seconds.`));
      }, timeoutMs);

      child.stdout?.on('data', chunk => {
        stdout += chunk.toString();
      });

      child.stderr?.on('data', chunk => {
        stderr += chunk.toString();
      });

      child.on('error', err => {
        clearTimeout(timer);
        reject(
          new Error(
            `OpenCode CLI error: ${err.message}. Ensure '${command}' is installed and available in PATH or configure provider in config.toml.`
          )
        );
      });

      child.on('close', code => {
        clearTimeout(timer);
        if (code === 0) {
          const full = stdout.trim();
          const extraction = extractResponseText(stdout);

          if (!extraction && stdout.includes('run opencode with a message')) {
            reject(
              new Error(
                `OpenCode CLI printed its usage/help instead of a response. Check 'opencode_args' in config.toml (expected e.g. ["run", "--format", "json"]).`
              )
            );
            return;
          }

          resolve(extraction || full || 'No output produced by OpenCode CLI.');
        } else {
          reject(
            new Error(
              `OpenCode CLI exited with code ${code}. ${stderr ? `Error details: ${stderr.trim()}` : ''}`
            )
          );
        }
      });

      if (child.stdin) {
        child.stdin.write(promptText);
        child.stdin.end();
      }
    });
  }

  public async completeStream(params: LlmCompletionParams, onChunk: (chunk: string) => void): Promise<string> {
    const full = await this.complete(params);
    onChunk(full);
    return full;
  }
}

export class LlamaCppClient implements LlmClient {
  private config: LlmConfig;

  constructor(config: LlmConfig) {
    this.config = config;
  }

  private run(params: LlmCompletionParams, onChunk?: (chunk: string) => void): Promise<string> {
    return new Promise((resolve, reject) => {
      const command = resolvePythonCommand();
      const timeoutMs = (this.config.timeout_seconds || 600) * 1000;
      const payload = {
        systemPrompt: params.systemPrompt,
        userMessage: params.userMessage,
        contextNotes: params.contextNotes || [],
        maxTokens: this.config.max_tokens || 512,
      };

      let child: ReturnType<typeof spawn>;
      try {
        const args = ['-m', 'src.backend.wikiforge.llm.cli'];
        let invocation = { command, args };
        if (this.config.privacyMode === 'airgapped') {
          assertSandboxAvailable();
          const sandbox: SandboxSpec = {
            rootDir: process.cwd(),
            writableDirs: [process.cwd(), path.join(process.cwd(), '.wiki-forge')],
            timeoutSeconds: this.config.timeout_seconds || 600,
            maxMemoryMb: 2048,
          };
          invocation = buildSandboxInvocation(command, args, sandbox);
        }
        child = spawn(invocation.command, invocation.args, {
          cwd: process.cwd(),
          env: buildAllowedEnv(),
          stdio: ['pipe', 'pipe', 'pipe'],
        });
      } catch (err) {
        reject(new Error(`Python process for the local LLM failed to spawn (${command}): ${String(err)}`));
        return;
      }

      let buffer = '';
      let stderr = '';
      let collected = '';
      const timer = setTimeout(() => {
        child.kill('SIGTERM');
        reject(new Error(`Local LLM process timed out after ${this.config.timeout_seconds || 600} seconds.`));
      }, timeoutMs);

      const handleLine = (line: string): void => {
        if (!line.trim()) return;
        let frames;
        try {
          frames = parseLlamaFrames(line);
        } catch (_err) {
          return;
        }
        const frame = frames[0];
        if (!frame) return;
        if ('error' in frame) {
          clearTimeout(timer);
          reject(new Error(`Local LLM error: ${frame.error}`));
          return;
        }
        const delta = frame.delta;
        if (!delta) return;
        collected += delta;
        onChunk?.(delta);
      };

      child.stdout?.on('data', chunk => {
        buffer += chunk.toString();
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() || '';
        for (const line of lines) handleLine(line);
      });
      child.stderr?.on('data', chunk => {
        stderr += chunk.toString();
      });
      child.on('error', err => {
        clearTimeout(timer);
        reject(new Error(`Local LLM process error: ${err.message}`));
      });
      child.on('close', code => {
        clearTimeout(timer);
        if (buffer.trim()) handleLine(buffer);
        if (code === 0) {
          resolve(collected);
          return;
        }
        reject(new Error(`Local LLM exited with code ${code}. ${stderr ? `Error details: ${stderr.trim()}` : ''}`));
      });

      if (child.stdin) {
        child.stdin.write(`${JSON.stringify(payload)}\n`);
        child.stdin.end();
      }
    });
  }

  public complete(params: LlmCompletionParams): Promise<string> {
    return this.run(params);
  }

  public completeStream(params: LlmCompletionParams, onChunk: (chunk: string) => void): Promise<string> {
    return this.run(params, onChunk);
  }
}

export class HttpLlmClient implements LlmClient {
  private config: LlmConfig;

  constructor(config: LlmConfig) {
    this.config = config;
  }

  public async complete(params: LlmCompletionParams): Promise<string> {
    let resultText = '';
    await this.completeStream(params, chunk => {
      resultText += chunk;
    });
    return resultText;
  }

  public async completeStream(params: LlmCompletionParams, onChunk: (chunk: string) => void): Promise<string> {
    const apiKeyEnvName = this.config.api_key_env || 'WIKIFORGE_LLM_API_KEY';
    const apiKey = process.env[apiKeyEnvName];

    if (!apiKey) {
      throw new Error(
        `API key environment variable '${apiKeyEnvName}' is not set. Please set export ${apiKeyEnvName}="your-key" in environment.`
      );
    }

    const isAnthropic = this.config.provider === 'anthropic';
    const model = this.config.model || (isAnthropic ? 'claude-3-5-sonnet-20241022' : 'gpt-4o');
    const maxTokens = this.config.max_tokens || 4096;
    const timeoutMs = (this.config.timeout_seconds || 60) * 1000;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      if (isAnthropic) {
        const url = this.config.api_base_url || 'https://api.anthropic.com/v1/messages';
        const userContent = buildUserContentWithContext(params.userMessage, params.contextNotes);

        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': apiKey,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model,
            max_tokens: maxTokens,
            stream: true,
            system: params.systemPrompt,
            messages: [{ role: 'user', content: userContent }],
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`Anthropic API request failed with status ${res.status}: ${errText}`);
        }

        return await readResponseBodyChunks(res, onChunk, line => {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6).trim();
            if (dataStr === '[DONE]') return null;
            try {
              const parsed = JSON.parse(dataStr) as { type?: string; delta?: { text?: string } };
              if (parsed.delta?.text) return parsed.delta.text;
            } catch (_e) {}
          }
          return null;
        });
      } else {
        // OpenAI compatible API
        const baseUrl = this.config.api_base_url || 'https://api.openai.com/v1';
        const url = baseUrl.endsWith('/chat/completions') ? baseUrl : `${baseUrl.replace(/\/+$/, '')}/chat/completions`;
        const userContent = buildUserContentWithContext(params.userMessage, params.contextNotes);

        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            max_tokens: maxTokens,
            stream: true,
            messages: [
              { role: 'system', content: params.systemPrompt },
              { role: 'user', content: userContent },
            ],
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const errText = await res.text();
          throw new Error(`OpenAI compatible API request failed with status ${res.status}: ${errText}`);
        }

        return await readResponseBodyChunks(res, onChunk, line => {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6).trim();
            if (dataStr === '[DONE]') return null;
            try {
              const parsed = JSON.parse(dataStr) as { choices?: Array<{ delta?: { content?: string } }> };
              if (parsed.choices?.[0]?.delta?.content) return parsed.choices[0].delta.content;
            } catch (_e) {}
          }
          return null;
        });
      }
    } finally {
      clearTimeout(timer);
    }
  }
}

export class OllamaClient implements LlmClient {
  private config: LlmConfig;

  constructor(config: LlmConfig) {
    this.config = config;
  }

  public async complete(params: LlmCompletionParams): Promise<string> {
    let resultText = '';
    await this.completeStream(params, chunk => {
      resultText += chunk;
    });
    return resultText;
  }

  public async completeStream(params: LlmCompletionParams, onChunk: (chunk: string) => void): Promise<string> {
    const baseUrl = this.config.api_base_url || 'http://localhost:11434';
    const url = baseUrl.endsWith('/api/chat') ? baseUrl : `${baseUrl.replace(/\/+$/, '')}/api/chat`;
    const model = this.config.model || 'llama3';
    const timeoutMs = (this.config.timeout_seconds || 60) * 1000;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const userContent = buildUserContentWithContext(params.userMessage, params.contextNotes);
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          stream: true,
          messages: [
            { role: 'system', content: params.systemPrompt },
            { role: 'user', content: userContent },
          ],
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Ollama API request failed with status ${res.status}: ${errText}`);
      }

      return await readResponseBodyChunks(res, onChunk, line => {
        try {
          const parsed = JSON.parse(line) as { message?: { content?: string } };
          if (parsed.message?.content) return parsed.message.content;
        } catch (_e) {}
        return null;
      });
    } finally {
      clearTimeout(timer);
    }
  }
}

async function readResponseBodyChunks(
  res: Response,
  onChunk: (chunk: string) => void,
  parseLine: (line: string) => string | null
): Promise<string> {
  let fullText = '';
  if (!res.body) return fullText;

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;
      const extracted = parseLine(trimmed);
      if (extracted) {
        fullText += extracted;
        onChunk(extracted);
      }
    }
  }

  if (buffer.trim()) {
    const extracted = parseLine(buffer.trim());
    if (extracted) {
      fullText += extracted;
      onChunk(extracted);
    }
  }

  return fullText;
}

function buildUserContentWithContext(userMessage: string, contextNotes?: WikiNote[]): string {
  if (!contextNotes || contextNotes.length === 0) {
    return redactSecrets(userMessage);
  }

  const contextText = contextNotes
    .map(n => {
      const trust = (n.frontmatter as Record<string, unknown> | undefined)?.trust;
      const body = trust === 'untrusted'
        ? wrapUntrusted(redactSecrets(n.content))
        : redactSecrets(n.content);
      return `--- Note: ${n.title} (ID: [[${n.id}]], Folder: ${n.folder}, Path: ${n.path}) ---\n${body}`;
    })
    .join('\n\n');

  return `Context notes from Wiki Knowledge Base:\n\n${contextText}\n\nUser Question / Task:\n${redactSecrets(userMessage)}`;
}

function buildFullPromptText(params: LlmCompletionParams): string {
  const userWithContext = buildUserContentWithContext(params.userMessage, params.contextNotes);
  return `=== SYSTEM INSTRUCTIONS ===\n${params.systemPrompt}\n\n=== USER INPUT ===\n${userWithContext}`;
}

/**
 * Parse the JSON event stream emitted by `opencode run --format json` and
 * concatenate the assistant text messages. Returns null when the output is
 * not JSON (e.g. plain text output).
 */
export function extractResponseText(rawStdout: string): string | null {
  const texts: string[] = [];

  for (const line of rawStdout.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;

    try {
      const event = JSON.parse(trimmed) as {
        type?: string;
        part?: { type?: string; text?: string };
      };
      if (event.type === 'text' && event.part?.type === 'text' && typeof event.part.text === 'string') {
        texts.push(event.part.text);
      }
    } catch {
      // Not a JSON line; ignore.
    }
  }

  return texts.length > 0 ? texts.join('\n') : null;
}

async function isFile(p: string): Promise<boolean> {
  try {
    return (await fs.stat(p)).isFile();
  } catch {
    return false;
  }
}

/**
 * Locate the opencode CLI binary on this machine.
 *
 * Priority:
 *   1. An explicit setting in config.toml that points to an existing file.
 *   2. The `OPENCODE_BIN` environment variable (explicit, e.g. in Docker).
 *   3. `opencode` resolved through the current PATH.
 *   4. Well-known install locations (`~/.opencode/bin`, `/usr/local/bin`, ...).
 */
export async function resolveOpenCodeCommand(configured?: string): Promise<string | null> {
  if (configured && configured.includes(path.sep) && (await isFile(configured))) {
    return configured;
  }

  const envBin = process.env.OPENCODE_BIN;
  
  if (envBin && (await isFile(envBin))) {
    return envBin;
  }

  try {
    const which = execFileSync('which', ['opencode'], { encoding: 'utf-8' }).trim();
    if (which && (await isFile(which))) {
      return which;
    }
  } catch {
    // `which` is unavailable or opencode is not on PATH.
  }

  const candidates = [
    path.join(os.homedir(), '.opencode', 'bin', 'opencode'),
    path.join(os.homedir(), '.local', 'bin', 'opencode'),
    '/usr/local/bin/opencode',
    '/usr/bin/opencode',
  ];
  for (const candidate of candidates) {
    if (await isFile(candidate)) {
      return candidate;
    }
  }

  return null;
}

/**
 * Verify that the opencode CLI is available and, when the project uses the
 * `opencode` provider, persist the detected absolute path into the
 * `opencode_command` key of the `[agent.llm]` section of `config.toml`.
 *
 * Returns the resolved path, or null when opencode could not be found or the
 * resolved path is already configured (nothing to update).
 */
export async function ensureOpenCodeConfigured(configPath: string): Promise<string | null> {
  try {
    const original = await fs.readFile(configPath, 'utf-8');
    const { agentLlmConfig } = parseConfigToml(original);
    if (agentLlmConfig.provider !== 'opencode') return null;

    const resolved = await resolveOpenCodeCommand(agentLlmConfig.opencode_command);
    if (!resolved) return null;

    // When the path was chosen via OPENCODE_BIN (e.g. container override),
    // keep it out of the shared config.toml so host and container don't clash.
    if (process.env.OPENCODE_BIN && (await isFile(process.env.OPENCODE_BIN))) {
      return resolved;
    }

    if (agentLlmConfig.opencode_command === resolved) return resolved;

    const lines = original.split(/\r?\n/);
    let section = '';
    let agentLlmStart = -1;
    let nextSection = lines.length;
    let changed = false;

    for (let i = 0; i < lines.length; i++) {
      const match = lines[i].match(/^\s*\[([^\]]+)\]/);
      if (match) {
        const name = match[1].trim();
        if (name === 'agent.llm') {
          section = name;
          agentLlmStart = agentLlmStart === -1 ? i : agentLlmStart;
        } else if (section === 'agent.llm') {
          nextSection = i;
          break;
        }
        continue;
      }

      if (section === 'agent.llm' && /^opencode_command\s*=/.test(lines[i].trim())) {
        lines[i] = `opencode_command = "${resolved}"`;
        changed = true;
      }
    }

    if (!changed && agentLlmStart !== -1) {
      lines.splice(nextSection, 0, `opencode_command = "${resolved}"`);
      changed = true;
    }

    if (changed) {
      await fs.writeFile(configPath, lines.join('\n'), 'utf-8');
    }
    return resolved;
  } catch {
    return null;
  }
}

/**
 * Minimal TOML parser helper for `config.toml` sections
 */
export function parseConfigToml(tomlContent: string): { agentLlmConfig: LlmConfig; projectContext: string; projectTitle: string } {
  let provider = 'opencode';
  let opencodeCommand = 'opencode';
  let opencodeArgs = ['run', '--format', 'json'];
  let apiBaseUrl = '';
  let apiKeyEnv = 'WIKIFORGE_LLM_API_KEY';
  let model = 'claude-sonnet-4-6';
  let maxTokens = 4096;
  let timeoutSeconds = 60;
  let dailyTokenLimit = 0;
  let softTokenLimit = 0;
  let hardTokenLimit = 0;
  let localEnabled = false;
  let localModelPath = './models/deepseek-r1-distill-qwen-1.5b-q4_k_m.gguf';
  let localNCtx = 8192;
  let localNThreads = 8;
  let localNBatch = 512;
  let localTemperature = 0.2;
  let projectContext = '';
  let projectTitle = '';
  const privacyMode = parsePrivacyMode(tomlContent);

  const lines = tomlContent.split(/\r?\n/);
  let currentSection = '';

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      currentSection = trimmed.slice(1, -1).trim();
      continue;
    }

    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;

    const key = trimmed.slice(0, eqIndex).trim();
    let rawVal = trimmed.slice(eqIndex + 1).trim();

    if (rawVal.includes('#')) {
      const commentIdx = rawVal.indexOf('#');
      const quoteCountBefore = (rawVal.slice(0, commentIdx).match(/"/g) || []).length;
      if (quoteCountBefore % 2 === 0) {
        rawVal = rawVal.slice(0, commentIdx).trim();
      }
    }

    const parseStringVal = (v: string): string => {
      if (v.startsWith('"') && v.endsWith('"')) {
        return v.slice(1, -1);
      }
      if (v.startsWith("'") && v.endsWith("'")) {
        return v.slice(1, -1);
      }
      return v;
    };

    if (currentSection === 'project') {
      if (key === 'context') projectContext = parseStringVal(rawVal);
      if (key === 'title') projectTitle = parseStringVal(rawVal);
    } else if (currentSection === 'llm.budget' || currentSection === 'agent.llm.budget') {
      if (key === 'daily_tokens') dailyTokenLimit = parseInt(rawVal, 10) || 0;
      if (key === 'soft_limit') softTokenLimit = parseInt(rawVal, 10) || 0;
      if (key === 'hard_limit') hardTokenLimit = parseInt(rawVal, 10) || 0;
    } else if (currentSection === 'llm.local') {
      if (key === 'enabled') localEnabled = rawVal.toLowerCase() === 'true';
      if (key === 'model_path') localModelPath = parseStringVal(rawVal);
      if (key === 'n_ctx') localNCtx = parseInt(rawVal, 10) || localNCtx;
      if (key === 'n_threads') localNThreads = parseInt(rawVal, 10) || localNThreads;
      if (key === 'n_batch') localNBatch = parseInt(rawVal, 10) || localNBatch;
      if (key === 'temperature') localTemperature = parseFloat(rawVal) || localTemperature;
    } else if (currentSection === 'agent.llm') {
      if (key === 'provider') provider = parseStringVal(rawVal);
      if (key === 'opencode_command') opencodeCommand = parseStringVal(rawVal);
      if (key === 'api_base_url') apiBaseUrl = parseStringVal(rawVal);
      if (key === 'api_key_env') apiKeyEnv = parseStringVal(rawVal);
      if (key === 'model') model = parseStringVal(rawVal);
      if (key === 'max_tokens') maxTokens = parseInt(rawVal, 10) || 4096;
      if (key === 'timeout_seconds') timeoutSeconds = parseInt(rawVal, 10) || 60;
      if (key === 'opencode_args') {
        try {
          opencodeArgs = JSON.parse(rawVal);
        } catch (_e) {
          // ignore
        }
      }
    }
  }

  const providerOverride = process.env.WIKIFORGE_LLM_PROVIDER?.trim();

  return {
    agentLlmConfig: {
      provider: providerOverride || provider,
      opencode_command: opencodeCommand,
      opencode_args: opencodeArgs,
      api_base_url: apiBaseUrl,
      api_key_env: apiKeyEnv,
      model,
      max_tokens: maxTokens,
      timeout_seconds: timeoutSeconds,
      local_enabled: localEnabled,
      local_model_path: localModelPath,
      local_n_ctx: localNCtx,
      local_n_threads: localNThreads,
      local_n_batch: localNBatch,
      local_temperature: localTemperature,
      dailyTokenLimit,
      softTokenLimit,
      hardTokenLimit,
      privacyMode,
    },
    projectContext,
    projectTitle,
  };
}

function resolvePythonCommand(): string {
  const probe = (command: string): boolean => {
    try {
      return spawnSync(command, ['--version'], { stdio: 'ignore', env: buildAllowedEnv() }).status === 0;
    } catch (_err) {
      return false;
    }
  };
  if (process.env.WIKIFORGE_PYTHON_BIN && probe(process.env.WIKIFORGE_PYTHON_BIN)) {
    return process.env.WIKIFORGE_PYTHON_BIN;
  }
  if (probe('python3')) return 'python3';
  if (probe('python')) return 'python';
  return 'python3';
}

export class LlmClientFactory {
  public static createClient(config: LlmConfig): LlmClient {
    if (config.privacyMode === 'airgapped' && AIRGAPPED_CLOUD_PROVIDERS.has(config.provider)) {
      throw new Error(`Provider '${config.provider}' is disabled in airgapped mode; use 'local' or 'ollama'`);
    }
    switch (config.provider) {
      case 'anthropic':
      case 'openai_compatible':
        return new HttpLlmClient(config);
      case 'ollama':
        return new OllamaClient(config);
      case 'local':
      case 'llama_cpp':
        return new LlamaCppClient(config);
      case 'opencode':
        return new OpenCodeCliClient(config);
      default:
        if (config.local_enabled && (!config.provider || config.provider === 'auto')) {
          return new LlamaCppClient(config);
        }
        return new OpenCodeCliClient(config);
    }
  }

  public static async createFromTomlFile(configPath: string): Promise<{ client: LlmClient; projectContext: string; projectTitle: string }> {
    try {
      const resolvedCommand = await ensureOpenCodeConfigured(configPath);
      const content = await fs.readFile(configPath, 'utf-8');
      const { agentLlmConfig, projectContext, projectTitle } = parseConfigToml(content);

      if (agentLlmConfig.provider === 'opencode' && resolvedCommand) {
        agentLlmConfig.opencode_command = resolvedCommand;
      }

      const baseClient = LlmClientFactory.createClient(agentLlmConfig);
      const stateDir = path.resolve(path.dirname(configPath), '..', '.wiki-forge');
      const client = agentLlmConfig.dailyTokenLimit && agentLlmConfig.dailyTokenLimit > 0
        ? new InstrumentedLlmClient(baseClient, agentLlmConfig.provider || 'unknown', agentLlmConfig.model || 'unknown', {
            dailyTokenLimit: agentLlmConfig.dailyTokenLimit || 0,
            softTokenLimit: agentLlmConfig.softTokenLimit || 0,
            hardTokenLimit: agentLlmConfig.hardTokenLimit || 0,
          }, stateDir)
        : baseClient;
      return {
        client,
        projectContext,
        projectTitle,
      };
    } catch (_err) {
      const defaultConfig: LlmConfig = {
        provider: 'opencode',
        opencode_command: 'opencode',
        opencode_args: ['run', '--format', 'json'],
      };
      return {
        client: LlmClientFactory.createClient(defaultConfig),
        projectContext: '',
        projectTitle: '',
      };
    }
  }
}
