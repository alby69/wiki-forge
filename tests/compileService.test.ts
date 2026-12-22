import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { CompileService, readCompileRegistry, walkRawFiles } from '@backend/server/services/compileService';
import { locateQuote, readCitationSidecar, reconcileNoteAnchors, sha256Text } from '@backend/server/services/claimAnchoring';
import { AgentServer } from '@backend/server/agentServer';
import type { Principal } from '@backend/server/bus/messageBus';

const SOURCE = `# Pentest locale

Il motore SLM gira su CPU senza GPU dedicata.
Il report viene salvato in formato OKF.
`;

async function fixture(): Promise<{ root: string; rawDir: string; cleanup: () => Promise<void> }> {
  const root = await fs.mkdtemp(path.join(process.cwd(), 'tmp-compile-'));
  const rawDir = path.join(root, 'raw');
  await fs.mkdir(path.join(rawDir, 'nested'), { recursive: true });
  await fs.mkdir(path.join(root, 'wiki', 'general'), { recursive: true });
  await fs.mkdir(path.join(root, 'config'), { recursive: true });
  await fs.writeFile(path.join(root, 'config', 'config.toml'), '[enterprise]\nenable_rbac = false\n', 'utf-8');
  await fs.writeFile(path.join(root, 'wiki', 'index.md'), '---\nokf_version: "0.2"\n---\n# Index\n', 'utf-8');
  await fs.writeFile(path.join(rawDir, 'nested', 'paper.md'), SOURCE, 'utf-8');
  return {
    root, rawDir,
    cleanup: () => fs.rm(root, { recursive: true, force: true }),
  };
}

function service(root: string, rawDir: string, response: string, extras: Partial<ConstructorParameters<typeof CompileService>[0]> = {}) {
  return new CompileService({
    projRoot: root,
    rawDir,
    llm: { complete: async () => response },
    systemPrompt: 'You are a compiler.',
    ...extras,
  });
}

describe('Phases 115–117 — lossless incremental compilation', () => {
  it('compiles a nested raw source from validated JSON claims and writes sidecar + registry', async () => {
    const { root, rawDir, cleanup } = await fixture();
    try {
      const response = JSON.stringify({
        operations: [{
          op: 'create_note',
          title: 'Motore SLM locale',
          claims: [{
            testo: 'Il motore SLM gira su CPU senza GPU dedicata.',
            source_id: 'raw-nested-paper',
            citazione_letterale: 'Il motore SLM gira su CPU senza GPU dedicata.',
          }],
        }],
      });
      const svc = service(root, rawDir, response);
      const [result] = await svc.compileAll();

      assert.equal(result.status, 'compiled');
      assert.deepEqual(result.newNotes, ['wiki/general/nested-paper.md']);
      assert.equal(result.unsupportedClaims.length, 0);
      assert.equal(result.renamedTo, 'raw/nested/paper_COMPILED.md');
      assert.ok(result.changesetId);

      const note = await fs.readFile(path.join(root, 'wiki/general/nested-paper.md'), 'utf-8');
      assert.match(note, /status: draft/);
      assert.match(note, /trust: untrusted/);
      assert.match(note, /\[\^src:raw-nested-paper#L3-L3\]/);
      assert.match(note, /raw\/nested\/paper_COMPILED\.md/);

      const sidecar = await readCitationSidecar(root, 'wiki/general/nested-paper.md');
      assert.ok(sidecar);
      assert.equal(sidecar.anchors.length, 1);
      assert.equal(sidecar.anchors[0].status, 'valid');
      assert.equal(sidecar.anchors[0].citedText, 'Il motore SLM gira su CPU senza GPU dedicata.');
      assert.equal(sidecar.anchors[0].stepSha256, sha256Text('Il motore SLM gira su CPU senza GPU dedicata.'));

      const registry = await readCompileRegistry(root);
      assert.equal(registry['raw/nested/paper.md'].sha256, sha256Text(SOURCE));
      assert.deepEqual(registry['raw/nested/paper.md'].notes, ['wiki/general/nested-paper.md']);
      assert.deepEqual(await walkRawFiles(rawDir), []);
    } finally {
      await cleanup();
    }
  });

  it('accepts a fenced markdown article and forces draft + untrusted', async () => {
    const { root, rawDir, cleanup } = await fixture();
    try {
      const article = '```markdown\n---\nokf_version: "0.2"\ntype: Note\ntitle: "Paper"\nstatus: stable\nsources:\n  - id: raw-nested-paper\n    resource: raw/nested/paper.md\n---\n\n# Paper\n\nUn contenuto importato sufficientemente lungo da essere considerato una nota.\n\n## Sources\n- [^src:raw-nested-paper#L3-L3] `raw/nested/paper.md`\n```';
      const [result] = await service(root, rawDir, article).compileAll();
      assert.equal(result.status, 'compiled');
      const note = await fs.readFile(path.join(root, 'wiki/general/nested-paper.md'), 'utf-8');
      assert.match(note, /status: draft/);
      assert.match(note, /trust: untrusted/);
      assert.ok(!note.includes('```markdown'));
    } finally {
      await cleanup();
    }
  });

  it('rejects an invalid response without renaming the raw file', async () => {
    const { root, rawDir, cleanup } = await fixture();
    try {
      const [result] = await service(root, rawDir, 'Non ho capito la richiesta.').compileAll();
      assert.equal(result.status, 'error');
      assert.match(result.error ?? '', /invalid compile response/);
      await fs.access(path.join(rawDir, 'nested', 'paper.md'));
      assert.deepEqual(await walkRawFiles(rawDir), ['nested/paper.md']);
    } finally {
      await cleanup();
    }
  });

  it('never promotes an unsupported claim to stable', async () => {
    const { root, rawDir, cleanup } = await fixture();
    try {
      const response = JSON.stringify({
        operations: [{
          op: 'create_note',
          title: 'Paper',
          claims: [{
            testo: 'Una frase inventata.',
            source_id: 'raw-nested-paper',
            citazione_letterale: 'questa citazione non esiste nella fonte',
          }],
        }],
      });
      const [result] = await service(root, rawDir, response).compileAll();
      assert.equal(result.status, 'compiled');
      assert.equal(result.unsupportedClaims.length, 1);
      const note = await fs.readFile(path.join(root, 'wiki/general/nested-paper.md'), 'utf-8');
      assert.match(note, /status: needs_review/);
      assert.match(note, /claim_support: unsupported/);
      const sidecar = await readCitationSidecar(root, 'wiki/general/nested-paper.md');
      assert.equal(sidecar?.anchors[0].status, 'unsupported');

      const agentServer = new AgentServer(root);
      const human: Principal = { actor: 'human:reviewer', roles: ['Reader', 'Contributor', 'KnowledgeEngineer', 'Admin'], source: 'idp' };
      const verdict = await agentServer.getBus().dispatch('review.verify', {
        note: 'wiki/general/nested-paper.md',
        reviewer: 'human:reviewer',
        setStable: true,
      }, { principal: human });
      const payload = verdict.kind === 'json' ? verdict.body : undefined;
      assert.equal((payload as any)?.error ?? verdict.kind, 'unsupported-claim');
    } finally {
      await cleanup();
    }
  });

  it('updates an existing note incrementally instead of creating a duplicate', async () => {
    const { root, rawDir, cleanup } = await fixture();
    try {
      await fs.writeFile(path.join(root, 'wiki', 'general', 'existing.md'), `---
okf_version: "0.2"
type: Note
title: "Motore SLM"
status: draft
sources:
  - id: raw-nested-paper
    resource: raw/nested/paper.md
---

# Motore SLM

- Affermazione preesistente [^src:raw-nested-paper#L3-L3]
`, 'utf-8');
      const response = JSON.stringify({
        operations: [{
          op: 'add_claim',
          target_note: 'existing',
          claims: [{
            testo: 'Il report viene salvato in formato OKF.',
            source_id: 'raw-nested-paper',
            citazione_letterale: 'Il report viene salvato in formato OKF.',
          }],
        }, {
          op: 'flag_conflict',
          conflict_with: 'existing',
          rationale: 'Possibile aggiornamento del formato di output',
        }],
      });
      const [result] = await service(root, rawDir, response, {
        readExistingNotes: async () => [{
          id: 'existing', title: 'Motore SLM', folder: 'general',
          path: 'wiki/general/existing.md', content: await fs.readFile(path.join(root, 'wiki', 'general', 'existing.md'), 'utf-8'),
        }],
      }).compileAll();

      assert.equal(result.status, 'compiled');
      assert.deepEqual(result.newNotes, []);
      assert.deepEqual(result.changedNotes, ['wiki/general/existing.md']);
      assert.equal(result.conflicts.length, 1);
      const note = await fs.readFile(path.join(root, 'wiki', 'general', 'existing.md'), 'utf-8');
      assert.match(note, /Affermazione preesistente/);
      assert.match(note, /Il report viene salvato in formato OKF\. \[\^src:raw-nested-paper#L4-L4\]/);
      const files = await fs.readdir(path.join(root, 'wiki', 'general'));
      assert.deepEqual(files.sort(), ['existing.md']);
      const sidecar = await readCitationSidecar(root, 'wiki/general/existing.md');
      assert.equal(sidecar?.anchors[0].status, 'valid');
    } finally {
      await cleanup();
    }
  });

  it('merges two sources about the same concept into one note with anchors to both', async () => {
    const { root, rawDir, cleanup } = await fixture();
    try {
      const second = path.join(rawDir, 'paper2.md');
      await fs.writeFile(second, '# Seconda fonte\n\nAnche il motore SLM gira su CPU senza GPU dedicata.\n', 'utf-8');
      const responseFor = (sourceId: string, quote: string) => JSON.stringify({
        operations: [{
          op: 'add_claim',
          target_note: 'existing',
          claims: [{ testo: quote, source_id: sourceId, citazione_letterale: quote }],
        }],
      });
      const notes = [{
        id: 'existing', title: 'Motore SLM', folder: 'general',
        path: 'wiki/general/existing.md',
        content: `---\nokf_version: "0.2"\ntype: Note\ntitle: "Motore SLM"\nstatus: draft\nsources:\n  - id: raw-nested-paper\n    resource: raw/nested/paper_COMPILED.md\n---\n\n# Motore SLM\n`,
      }];
      await fs.writeFile(path.join(root, 'wiki', 'general', 'existing.md'), notes[0].content, 'utf-8');

      await service(root, rawDir, responseFor('raw-nested-paper', 'Il motore SLM gira su CPU senza GPU dedicata.'), {
        readExistingNotes: async () => notes,
      }).compileRawFile('nested/paper.md');
      await service(root, rawDir, responseFor('raw-paper2', 'Anche il motore SLM gira su CPU senza GPU dedicata.'), {
        readExistingNotes: async () => notes,
      }).compileRawFile('paper2.md');

      const note = await fs.readFile(path.join(root, 'wiki', 'general', 'existing.md'), 'utf-8');
      assert.match(note, /\[\^src:raw-nested-paper#L3-L3\]/);
      assert.match(note, /\[\^src:raw-paper2#L3-L3\]/);
      assert.match(note, /id: raw-paper2/);
      const sidecar = await readCitationSidecar(root, 'wiki/general/existing.md');
      assert.equal(sidecar?.anchors.length, 2);
      assert.ok(sidecar?.anchors.every(anchor => anchor.status === 'valid'));
      const files = await fs.readdir(path.join(root, 'wiki', 'general'));
      assert.deepEqual(files, ['existing.md']);
    } finally {
      await cleanup();
    }
  });

  it('relocates a moved step by hash and marks needs_review when the step changes', async () => {
    assert.ok(locateQuote(SOURCE, 'Il motore SLM gira su CPU senza GPU dedicata.'));
    const { root, rawDir, cleanup } = await fixture();
    try {
      const response = JSON.stringify({
        operations: [{
          op: 'create_note',
          title: 'Paper',
          claims: [{
            testo: 'Il motore SLM gira su CPU senza GPU dedicata.',
            source_id: 'raw-nested-paper',
            citazione_letterale: 'Il motore SLM gira su CPU senza GPU dedicata.',
          }],
        }],
      });
      await service(root, rawDir, response).compileAll();

      const sourcePath = path.join(rawDir, 'nested', 'paper_COMPILED.md');
      const shifted = `# Pentest locale\n\nNuova riga inserita sopra.\n${SOURCE.split('\n').slice(2).join('\n')}`;
      await fs.writeFile(sourcePath, shifted, 'utf-8');
      let notePath = path.join(root, 'wiki/general/nested-paper.md');
      let drift = await reconcileNoteAnchors(root, notePath);
      assert.equal(drift.moved, 1);
      assert.equal(drift.needsReview, 0);
      let note = await fs.readFile(notePath, 'utf-8');
      assert.match(note, /#L4-L4/);

      await fs.writeFile(sourcePath, shifted.replace('senza GPU dedicata', 'con GPU dedicata'), 'utf-8');
      notePath = path.join(root, 'wiki/general/nested-paper.md');
      drift = await reconcileNoteAnchors(root, notePath);
      assert.equal(drift.needsReview, 1);
      note = await fs.readFile(notePath, 'utf-8');
      assert.match(note, /status: needs_review/);
    } finally {
      await cleanup();
    }
  });
});
