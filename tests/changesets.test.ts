import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as http from 'node:http';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { AgentServer } from '@backend/server/agentServer';

describe('A7 — changeset Plan / Review / Apply', () => {
  let tmpDir: string;
  let baseUrl: string;
  let server: http.Server;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(process.cwd(), 'tmp-changesets-'));
    await fs.mkdir(path.join(tmpDir, 'wiki'), { recursive: true });
    const agentServer = new AgentServer(tmpDir);
    server = http.createServer((req, res) => {
      void agentServer.handleRequest(req, res).then((handled) => {
        if (!handled) { res.writeHead(404); res.end(); }
      });
    });
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', () => resolve()));
    baseUrl = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  });

  afterEach(async () => {
    await new Promise<void>(resolve => server.close(() => resolve()));
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  async function post<T = any>(url: string, body?: unknown): Promise<{ status: number; body: T }> {
    const res = await fetch(baseUrl + url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() as T };
  }

  it('stages LLM edits without touching the wiki, then applies after review', async () => {
    const note = path.join(tmpDir, 'wiki', 'note.md');
    await fs.writeFile(note, '# Old\n\ntext to replace\n', 'utf-8');

    const staged = await post('/api/v1/changesets', {
      description: 'LLM proposal',
      author: 'agent:chat',
      rationale: 'grounded in wiki',
      sources: ['chat'],
      edits: [{ file: 'wiki/note.md', action: 'modify', find: 'text to replace', replace: 'new text' }],
    });
    assert.equal(staged.status, 201);
    const id = (staged.body as any).changeset.id;
    assert.match(id, /^cs-/);

    // Nothing was written yet.
    assert.match(await fs.readFile(note, 'utf-8'), /text to replace/);
    const pending = await (await fetch(`${baseUrl}/api/v1/changesets?status=pending`)).json() as any;
    assert.equal(pending.changesets.length, 1);

    const applied = await post(`/api/v1/changesets/${id}/apply`);
    assert.equal(applied.status, 200);
    assert.deepEqual((applied.body as any).appliedFiles, ['wiki/note.md']);
    assert.match(await fs.readFile(note, 'utf-8'), /new text/);

    const stillPending = await (await fetch(`${baseUrl}/api/v1/changesets?status=pending`)).json() as any;
    assert.equal(stillPending.changesets.length, 0);
  });

  it('rejects a changeset without modifying the file', async () => {
    const note = path.join(tmpDir, 'wiki', 'note.md');
    await fs.writeFile(note, 'original', 'utf-8');
    const staged = await post('/api/v1/changesets', {
      description: 'to reject',
      edits: [{ file: 'wiki/note.md', action: 'modify', proposed_content: 'replacement' }],
    });
    const id = (staged.body as any).changeset.id;

    const rejected = await post(`/api/v1/changesets/${id}/reject`, { reason: 'not grounded' });
    assert.equal(rejected.status, 200);
    assert.equal((rejected.body as any).changeset.status, 'rejected');
    assert.equal(await fs.readFile(note, 'utf-8'), 'original');
  });

  it('refuses a find block that no longer exists', async () => {
    await fs.writeFile(path.join(tmpDir, 'wiki', 'note.md'), 'original', 'utf-8');
    const staged = await post('/api/v1/changesets', {
      description: 'stale edit',
      edits: [{ file: 'wiki/note.md', action: 'modify', find: 'missing', replace: 'x' }],
    });
    const id = (staged.body as any).changeset.id;
    const applied = await post(`/api/v1/changesets/${id}/apply`);
    assert.equal(applied.status, 400);
    assert.match((applied.body as any).error, /Find block not found/);
  });

  it('refuses paths that escape the project root', async () => {
    const escaped = await post('/api/v1/changesets', {
      description: 'traversal',
      edits: [{ file: '../outside.md', action: 'create', proposed_content: 'x' }],
    });
    assert.equal(escaped.status, 400);
  });

  it('delete edits go through the trash, not unlink', async () => {
    const note = path.join(tmpDir, 'wiki', 'doomed.md');
    await fs.writeFile(note, 'keep me', 'utf-8');
    const staged = await post('/api/v1/changesets', {
      description: 'remove note',
      edits: [{ file: 'wiki/doomed.md', action: 'delete' }],
    });
    const id = (staged.body as any).changeset.id;
    assert.equal((await post(`/api/v1/changesets/${id}/apply`)).status, 200);
    await assert.rejects(() => fs.access(note), /ENOENT/);

    const trash = await (await fetch(`${baseUrl}/api/wiki/trash`)).json() as any;
    assert.equal(trash.entries.length, 1);
    assert.equal(trash.entries[0].originalPath, 'wiki/doomed.md');
  });

  it('previews a three-way conflict and applies the human resolution byte-for-byte', async () => {
    const note = path.join(tmpDir, 'wiki', 'note.md');
    const base = 'title: Old\nbody one\nbody two\n';
    const ours = 'title: Ours\nbody one changed by user\nbody two\n';
    const theirs = 'title: Proposed\nbody one proposed\nbody two\n';
    await fs.writeFile(note, base, 'utf-8');

    const staged = await post('/api/v1/changesets', {
      description: 'conflicting proposal',
      edits: [{ file: 'wiki/note.md', action: 'modify', proposed_content: theirs, requireOriginal: true }],
    });
    const id = (staged.body as any).changeset.id;
    await fs.writeFile(note, ours, 'utf-8');

    const detail = await (await fetch(`${baseUrl}/api/v1/changesets/${id}`)).json() as any;
    assert.equal(detail.success, true);
    assert.equal(detail.conflicts.length, 1);
    assert.equal(detail.conflicts[0].file, 'wiki/note.md');
    assert.equal(detail.conflicts[0].conflicts, 1);
    assert.equal(detail.conflicts[0].currentSha256, createHash('sha256').update(ours).digest('hex'));

    const resolved = 'title: Resolved\nbody one agreed\nbody two\n';
    const applied = await post(`/api/v1/changesets/${id}/apply`, {
      resolutions: { 'wiki/note.md': resolved },
    });
    assert.equal(applied.status, 200);

    const onDisk = await fs.readFile(note, 'utf-8');
    assert.equal(onDisk, resolved);
    assert.equal(createHash('sha256').update(onDisk).digest('hex'), createHash('sha256').update(resolved).digest('hex'));

    const stored = await (await fetch(`${baseUrl}/api/v1/changesets/${id}`)).json() as any;
    assert.equal(stored.changeset.status, 'applied');
    assert.equal(
      stored.changeset.edits[0].resolutionSha256,
      createHash('sha256').update(resolved).digest('hex'),
    );
  });

  it('refuses unresolved conflict markers', async () => {
    const note = path.join(tmpDir, 'wiki', 'note.md');
    await fs.writeFile(note, 'base one\nshared\n', 'utf-8');
    const staged = await post('/api/v1/changesets', {
      description: 'marker guard',
      edits: [{ file: 'wiki/note.md', action: 'modify', proposed_content: 'proposed one\nshared\n' }],
    });
    const id = (staged.body as any).changeset.id;
    await fs.writeFile(note, 'ours one\nshared\n', 'utf-8');
    const applied = await post(`/api/v1/changesets/${id}/apply`, {
      resolutions: { 'wiki/note.md': '<<<<<<< ours\nx\n=======\ny\n>>>>>>> theirs\n' },
    });
    assert.equal(applied.status, 400);
    assert.match((applied.body as any).error, /Unresolved conflict markers/);
    assert.equal(await fs.readFile(note, 'utf-8'), 'ours one\nshared\n');
  });

  it('commits an applied changeset with a stable SHA256 round-trip', async () => {
    const note = path.join(tmpDir, 'wiki', 'note.md');
    const git = (args: string[]): string => {
      const result = spawnSync('git', args, { cwd: tmpDir, encoding: 'utf-8' });
      assert.equal(result.status, 0, result.stderr);
      return result.stdout.trim();
    };

    await fs.writeFile(note, 'version one\n', 'utf-8');
    git(['init', '-b', 'main']);
    git(['config', 'user.email', 'wiki-forge@example.invalid']);
    git(['config', 'user.name', 'Wiki Forge Test']);
    git(['add', '--', 'wiki/note.md']);
    git(['commit', '-m', 'baseline']);

    const staged = await post('/api/v1/changesets', {
      description: 'git round-trip',
      edits: [{ file: 'wiki/note.md', action: 'modify', proposed_content: 'version two\n' }],
    });
    const id = (staged.body as any).changeset.id;
    assert.equal((await post(`/api/v1/changesets/${id}/apply`)).status, 200);

    const roundtrip = await post('/api/git/roundtrip', { id, message: 'apply reviewed changeset' });
    assert.equal(roundtrip.status, 200);
    assert.match((roundtrip.body as any).commit, /^[0-9a-f]{40}$/);
    assert.deepEqual((roundtrip.body as any).files, ['wiki/note.md']);
    assert.equal(
      (roundtrip.body as any).sha256['wiki/note.md'],
      createHash('sha256').update('version two\n').digest('hex'),
    );
    assert.equal(git(['show', 'HEAD:wiki/note.md']), 'version two');

    const status = await (await fetch(`${baseUrl}/api/git/status`)).json() as any;
    assert.equal(status.success, true);
    assert.equal(status.branch, 'main');
  });
});
