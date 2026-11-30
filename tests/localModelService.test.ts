import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { createHash } from 'node:crypto';
import { DEFAULT_MAX_BODY_BYTES } from '@backend/server/api/http';
import { ProjectService } from '@backend/server/projectService';
import { LocalModelService, LOCAL_MODEL_LIMITS } from '@backend/server/services/localModelService';
import { GGUF_CHUNK_BYTES } from '@shared/llm/gguf';

function gguf(size = 32): Buffer {
  const buffer = Buffer.alloc(size, 7);
  buffer.write('GGUF', 0, 'utf8');
  buffer.writeUInt32LE(3, 4);
  buffer.writeBigUInt64LE(1n, 8);
  buffer.writeBigUInt64LE(0n, 16);
  return buffer;
}

function split(base64: string, parts: number): string[] {
  const bytes = Buffer.from(base64, 'base64');
  const size = Math.ceil(bytes.byteLength / parts);
  const chunks: string[] = [];
  for (let index = 0; index < bytes.byteLength; index += size) {
    chunks.push(bytes.subarray(index, index + size).toString('base64'));
  }
  return chunks;
}

describe('Local GGUF model registry', () => {
  let rootDir: string;
  let projects: ProjectService;
  let invalidations: number;
  let models: LocalModelService;

  beforeEach(async () => {
    rootDir = await fs.mkdtemp(path.join(process.cwd(), 'tmp-local-gguf-'));
    projects = new ProjectService(rootDir);
    invalidations = 0;
    models = new LocalModelService({
      rootDir,
      projects,
      invalidateLlmClient: () => { invalidations += 1; },
    });
  });

  afterEach(async () => {
    await fs.rm(rootDir, { recursive: true, force: true });
  });

  it('keeps the GGUF chunk below the default gateway JSON body limit after base64 encoding', () => {
    assert.equal(LOCAL_MODEL_LIMITS.chunkBytes, GGUF_CHUNK_BYTES);
    const encodedBytes = Math.ceil(GGUF_CHUNK_BYTES / 3) * 4;
    assert.ok(encodedBytes + 1024 < DEFAULT_MAX_BODY_BYTES);
  });

  async function upload(payload: Buffer, fileName = 'tiny.Q4_K_M.gguf') {
    const chunks = split(payload.toString('base64'), 2);
    const { uploadId } = await models.startUpload(fileName, payload.byteLength, chunks.length);
    for (let index = 0; index < chunks.length; index += 1) {
      await models.writeChunk(uploadId, index, chunks[index]);
    }
    return models.finalizeUpload(uploadId);
  }

  it('assembles chunked uploads, validates GGUF magic and registers the model', async () => {
    const payload = gguf(32);
    const { model } = await upload(payload);

    assert.equal(model.name, 'tiny.Q4_K_M.gguf');
    assert.equal(model.relativePath, 'models/tiny.Q4_K_M.gguf');
    assert.equal(model.size, payload.byteLength);
    assert.match(model.checksumSha256, /^[0-9a-f]{64}$/);
    assert.deepEqual(await fs.readFile(path.join(rootDir, model.relativePath)), payload);

    const listed = await models.list();
    assert.equal(listed.models.length, 1);
    assert.equal(listed.models[0].id, model.id);
  });

  it('rejects non-GGUF payloads without registering anything', async () => {
    await assert.rejects(
      () => upload(Buffer.concat([Buffer.from('NOPE'), Buffer.alloc(28, 1)])),
      /missing GGUF magic/,
    );
    const listed = await models.list();
    assert.equal(listed.models.length, 0);
  });

  it('rejects path traversal in file names and incomplete uploads', async () => {
    await assert.rejects(
      () => models.startUpload('../../evil.gguf', 4, 1),
      /basename|safe characters/,
    );

    const { uploadId } = await models.startUpload('partial.gguf', 8, 2);
    await models.writeChunk(uploadId, 0, Buffer.from('GGUF').toString('base64'));
    await assert.rejects(() => models.finalizeUpload(uploadId), /Upload incomplete/);
  });

  it('activates the model, rewrites root config and invalidates the cached LLM client', async () => {
    const { model } = await upload(gguf(32), 'activated.gguf');

    const result = await models.activate(model.id);
    assert.equal(result.model.active, true);
    assert.equal(invalidations, 1);

    const config = await projects.readProjectConfig('default');
    assert.deepEqual(config.agent, { llm: { provider: 'local' } });
    assert.deepEqual(config.llm, { local: { enabled: true, model_path: 'models/activated.gguf' } });

    const listed = await models.list();
    assert.equal(listed.activeModelPath, 'models/activated.gguf');
    assert.equal(listed.models[0].active, true);
  });

  it('deactivates the local GGUF, restores the previous provider and invalidates the cached LLM client', async () => {
    await projects.mergeProjectConfig('default', {
      agent: { llm: { provider: 'opencode', model: 'claude-sonnet-4-6' } },
    });
    const { model } = await upload(gguf(32), 'restorable.gguf');
    await models.activate(model.id);
    assert.equal(invalidations, 1);

    const result = await models.deactivate();
    assert.equal(result.activeModelPath, '');
    assert.equal(result.provider, 'opencode');
    assert.equal(invalidations, 2);

    const config = await projects.readProjectConfig('default');
    assert.deepEqual((config.agent as Record<string, unknown>).llm, {
      provider: 'opencode',
      model: 'claude-sonnet-4-6',
    });
    assert.deepEqual((config.llm as Record<string, unknown>).local, {
      enabled: false,
      model_path: '',
    });

    const listed = await models.list();
    assert.equal(listed.activeModelPath, '');
    assert.equal(listed.models[0].active, false);
  });

  it('verifies an expected SHA-256 on chunked uploads', async () => {
    const payload = gguf(48);
    const expected = createHash('sha256').update(payload).digest('hex');
    const chunks = split(payload.toString('base64'), 2);
    const { uploadId } = await models.startUpload('verified.gguf', payload.byteLength, chunks.length, expected);
    for (let index = 0; index < chunks.length; index += 1) {
      await models.writeChunk(uploadId, index, chunks[index]);
    }
    const { model } = await models.finalizeUpload(uploadId);
    assert.equal(model.checksumSha256, expected);
  });

  it('rejects an upload whose SHA-256 does not match the declaration', async () => {
    const payload = gguf(48);
    const chunks = split(payload.toString('base64'), 2);
    const { uploadId } = await models.startUpload('bad.gguf', payload.byteLength, chunks.length, '0'.repeat(64));
    for (let index = 0; index < chunks.length; index += 1) {
      await models.writeChunk(uploadId, index, chunks[index]);
    }
    await assert.rejects(() => models.finalizeUpload(uploadId), /checksum does not match/);
  });

  it('registers a local path only with the exact SHA-256 and a valid header', async () => {
    const payload = gguf(64);
    const source = path.join(rootDir, 'local-model.gguf');
    await fs.writeFile(source, payload);
    const checksum = createHash('sha256').update(payload).digest('hex');

    await assert.rejects(
      () => models.registerPath('local-model.gguf'),
      /mandatory/,
    );
    await assert.rejects(
      () => models.registerPath('local-model.gguf', 'f'.repeat(64)),
      /checksum does not match/,
    );
    const { model } = await models.registerPath('local-model.gguf', checksum);
    assert.equal(model.name, 'local-model.gguf');
    assert.equal(model.checksumSha256, checksum);
    assert.deepEqual(await fs.readFile(path.join(rootDir, model.relativePath)), payload);
  });
});
