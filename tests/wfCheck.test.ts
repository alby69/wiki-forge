import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { promisify } from 'node:util';
import { checkVault, formatVaultReport, sha256 } from '../scripts/wfCheckCore.mjs';

const execFileAsync = promisify(execFile);

function okfNote(sources: string, bullets: string[]): string {
  return `---\nokf_version: "0.2"\ntype: Note\ntitle: "Prova"\nstatus: draft\nsources:\n${sources}\n---\n\n# Prova\n\n${bullets.map(b => `- ${b}`).join('\n')}\n`;
}

describe('Phase 120 — wf check on any Obsidian vault', () => {
  it('is clean and byte-preserving on a vault created without Wiki-Forge', async () => {
    const root = await fs.mkdtemp(path.join(process.cwd(), 'tmp-wf-check-plain-'));
    try {
      await fs.mkdir(path.join(root, 'note'), { recursive: true });
      const files = {
        'note/Appunti.md': '# Appunti\n\n- Idea 1\n- Idea 2 [[Altro]]\n',
        'note/Altro.md': '# Altro\n\nUna nota qualunque.\n',
      };
      for (const [rel, content] of Object.entries(files)) {
        await fs.writeFile(path.join(root, rel), content, 'utf-8');
      }

      const report = await checkVault(root);
      assert.equal(report.note_count, 2);
      assert.equal(report.bytes_modified, 0);
      assert.equal(report.issue_count, 0);
      assert.equal(report.ok, true);
      assert.match(formatVaultReport(report), /byte modificati: 0/);

      for (const [rel, content] of Object.entries(files)) {
        assert.equal(await fs.readFile(path.join(root, rel), 'utf-8'), content);
      }
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });

  it('reports valid/broken/missing anchors, changed sources, conflicts and unproved claims', async () => {
    const root = await fs.mkdtemp(path.join(process.cwd(), 'tmp-wf-check-okf-'));
    try {
      await fs.mkdir(path.join(root, 'raw'), { recursive: true });
      await fs.mkdir(path.join(root, 'wiki'), { recursive: true });
      const srcA = '# Sorgente A\n\nLa soglia di rischio è fissata al 70%.\n';
      const srcB = '# Sorgente B\n\nLa soglia di rischio è fissata al 55%.\n';
      await fs.writeFile(path.join(root, 'raw/a.md'), srcA, 'utf-8');
      await fs.writeFile(path.join(root, 'raw/b.md'), srcB, 'utf-8');

      await fs.writeFile(path.join(root, 'wiki/a.md'), okfNote(
        `  - id: src-a\n    resource: raw/a.md\n    sha256: ${sha256(srcA)}`,
        ['La soglia di rischio è fissata al 70%. [^src:src-a#L3-L3]', 'Affermazione senza prova'],
      ), 'utf-8');
      await fs.writeFile(path.join(root, 'wiki/b.md'), okfNote(
        `  - id: src-b\n    resource: raw/b.md\n    sha256: ${sha256(srcB)}`,
        ['La soglia di rischio è fissata al 55%. [^src:src-b#L3-L3]', 'Ancora rotta [^src:src-b#L99-L99]'],
      ), 'utf-8');
      await fs.writeFile(path.join(root, 'wiki/c.md'), okfNote(
        '  - id: src-c\n    resource: raw/mancante.md',
        ['Citazione senza fonte [^src:src-x#L1-L1]'],
      ), 'utf-8');

      const report = await checkVault(root);
      assert.equal(report.anchors_valid, 2);
      assert.equal(report.anchors_broken.length, 1);
      assert.equal(report.anchors_missing.length, 2);
      assert.equal(report.claims_without_proof.length, 1);
      assert.ok(report.conflicts.some(conflict => /quantità diverse/.test(conflict.detail)));
      assert.equal(report.bytes_modified, 0);
      assert.equal(report.ok, false);

      // Changing a source under a declared sha256 must be reported, with no writes.
      await fs.writeFile(path.join(root, 'raw/a.md'), `${srcA}\nRiga aggiunta.\n`, 'utf-8');
      const drift = await checkVault(root);
      assert.equal(drift.changed_sources.length, 1);
      assert.equal(drift.changed_sources[0].resource, 'raw/a.md');
      assert.equal(drift.bytes_modified, 0);
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });

  it('exposes a one-command CLI with JSON output and CI exit codes', async () => {
    const root = await fs.mkdtemp(path.join(process.cwd(), 'tmp-wf-check-cli-'));
    try {
      await fs.writeFile(path.join(root, 'Nota.md'), '# Nota\n\nTesto.\n', 'utf-8');
      const cli = path.join(process.cwd(), 'bin', 'wf-check.mjs');
      const healthy = await execFileAsync(process.execPath, [cli, root, '--json']);
      assert.equal(JSON.parse(healthy.stdout).ok, true);

      await fs.writeFile(path.join(root, 'Rotta.md'), '---\ntype: Note\nsources:\n  - id: x\n    resource: assente.md\n---\n\n- [^src:x#L1-L1]\n', 'utf-8');
      await assert.rejects(
        () => execFileAsync(process.execPath, [cli, root, '--json']),
        (error: { code?: number; stdout?: string }) => {
          assert.equal(error.code, 1);
          assert.equal(JSON.parse(error.stdout ?? '{}').ok, false);
          return true;
        },
      );
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });
});
