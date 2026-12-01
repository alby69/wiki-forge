/**
 * Ingestion queue module: wraps the Python ingestion/conversion tools.
 *
 * Dependencies are injected so this module never imports `AgentServer` or any
 * HTTP type. The streaming command returns an `SseResult` that the gateway
 * adapts to the response, keeping the SSE frames byte-for-byte compatible.
 */

import * as path from 'node:path';
import { error, sse, type ApiResult } from '../api/http';
import type { DomainModule, MessageBus } from '../bus/messageBus';
import { spawnPythonManaged } from '../process/pythonProcessClient';
import { assertSandboxAvailable } from '../process/sandbox';
import { loadPrivacyMode } from '../privacy/policy';
import { runPythonJson, type PythonTool } from './pythonTool';

export interface EnqueuePayload {
  filePath?: string;
}

export class IngestionModule implements DomainModule {
  readonly name = 'ingestion';

  constructor(private readonly tool: PythonTool) {}

  register(bus: MessageBus): void {
    bus.register('ingest.queue.list', (_payload, context) => this.list(context.projectId));
    bus.register<EnqueuePayload>('ingest.queue.add', (payload, context) => this.add(payload, context.projectId));
    bus.register('ingest.queue.process', (_payload, context) => this.process(context.projectId));
  }

  list(projectId: string): Promise<ApiResult> {
    return runPythonJson(this.tool, 'scripts/ingest_queue.py', ['list', '--json'], projectId, '{"items":[]}');
  }

  add(payload: EnqueuePayload, projectId: string): Promise<ApiResult> {
    return runPythonJson(
      this.tool,
      'scripts/ingest_queue.py',
      ['enqueue', '--file', payload.filePath as string, '--json'],
      projectId,
      '{"success":true}',
    );
  }

  async process(projectId: string): Promise<ApiResult> {
    try {
      const cwd = await this.tool.resolveRoot(projectId);
      const script = this.tool.pathFor('scripts/conv2md.py');
      const privacyMode = await loadPrivacyMode(cwd);
      if (privacyMode === 'airgapped') assertSandboxAvailable();
      return sse((res) => {
        res.write(`data: ${JSON.stringify({ type: 'start', message: 'Starting ingestion queue processing...' })}\n\n`);
        const managed = spawnPythonManaged({
          command: this.tool.pythonCmd,
          args: [script, '--json'],
          cwd,
          extraEnv: {
            PYTHONUNBUFFERED: '1',
            PYTHONIOENCODING: 'utf-8',
            WIKIFORGE_PROJECT_ID: projectId,
            WIKI_FORGE_WIKI_DIR: path.join(cwd, 'wiki'),
          },
          sandbox: privacyMode === 'airgapped'
            ? {
                rootDir: cwd,
                writableDirs: [cwd, path.join(cwd, '.wiki-forge')],
                timeoutSeconds: 900,
                maxMemoryMb: 1024,
              }
            : undefined,
          onStdout: (text) => {
            res.write(`data: ${JSON.stringify({ type: 'stdout', text })}\n\n`);
          },
          onStderr: (text) => {
            res.write(`data: ${JSON.stringify({ type: 'stderr', text })}\n\n`);
          },
        });
        void managed.done.then((result) => {
          if (result.error) {
            res.write(`data: ${JSON.stringify({ type: 'stderr', text: `Failed to start process: ${result.error.message}` })}\n\n`);
          }
          if (result.truncated) {
            res.write(`data: ${JSON.stringify({ type: 'stderr', text: 'Output truncated by subprocess limit' })}\n\n`);
          }
          res.write(`data: ${JSON.stringify({ type: 'exit', code: result.code })}\n\n`);
          res.write('data: [DONE]\n\n');
          res.end();
        });
      });
    } catch (err) {
      return error(String(err), 500);
    }
  }
}

export function createIngestionModule(tool: PythonTool): IngestionModule {
  return new IngestionModule(tool);
}
