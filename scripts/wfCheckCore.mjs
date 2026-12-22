#!/usr/bin/env node
/**
 * Phase 120 — read-only deterministic checker for any Obsidian vault.
 *
 * Zero external dependencies, no server, no Docker, no migration, no writes.
 * Used by `wf check <cartella>`, by the standalone `wf-check` binary and by
 * `.github/workflows/vault-check.yml`. Guarantees byte-for-byte immutability
 * by hashing every file before and after the scan.
 */

import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import * as path from 'node:path';

const SKIP_DIRS = new Set(['.git', '.obsidian', '.wiki-forge', 'node_modules', '.trash', 'output']);
const ANCHOR_RE = /\[\^src:([^\]#]+)#L(\d+)(?:-L(\d+))?\]/g;
const STOPWORDS = new Set([
  'la', 'il', 'lo', 'le', 'i', 'gli', 'un', 'una', 'dei', 'delle', 'del', 'della',
  'di', 'da', 'in', 'con', 'per', 'su', 'sul', 'sulla', 'che', 'e', 'o', 'a', 'al',
  'alla', 'ai', 'agli', 'alle', 'non', 'sono', 'è', 'nel', 'nella', 'nei', 'nelle',
  'the', 'a', 'an', 'of', 'to', 'and', 'or', 'for', 'on', 'with', 'is', 'are', 'by',
]);

export function sha256(content) {
  return createHash('sha256').update(content, 'utf-8').digest('hex');
}

export function tokenize(value) {
  return Array.from(new Set(
    (String(value ?? '').toLowerCase().match(/[^\W_]+/gu) ?? [])
      .filter(token => token.length > 2 && !STOPWORDS.has(token) && !/^\d+$/.test(token)),
  ));
}

function splitFrontmatter(raw) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw);
  if (!match) return { block: '', body: raw, fm: {} };
  const fm = {};
  for (const line of match[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z_][\w-]*)\s*:\s*(.*)$/.exec(line);
    if (kv) fm[kv[1]] = kv[2].trim().replace(/^["']|["']$/g, '');
  }
  return { block: match[1], body: raw.slice(match[0].length), fm };
}

function parseSources(block) {
  const section = /^sources\s*:\s*$/m.exec(block);
  if (!section) return [];
  const rest = block.slice(section.index + section[0].length);
  const end = /^[A-Za-z_][\w-]*\s*:/m.exec(rest);
  const body = end ? rest.slice(0, end.index) : rest;
  const refs = [];
  let current = null;
  for (const line of body.split(/\r?\n/)) {
    const item = /^\s*-\s+id\s*:\s*(\S+)\s*$/.exec(line);
    if (item) {
      current = { id: item[1], resource: '', sha256: '' };
      refs.push(current);
      continue;
    }
    if (!current) continue;
    const field = /^\s+(resource|sha256)\s*:\s*(\S+)\s*$/.exec(line);
    if (field) current[field[1]] = field[2].replace(/^["']|["']$/g, '');
  }
  return refs;
}

export async function listMarkdownFiles(rootDir) {
  const found = [];
  async function walk(dir, prefix) {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) await walk(path.join(dir, entry.name), prefix ? `${prefix}/${entry.name}` : entry.name);
      } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
        found.push(prefix ? `${prefix}/${entry.name}` : entry.name);
      }
    }
  }
  await walk(rootDir, '');
  return found;
}

async function fingerprintAll(rootDir) {
  const files = await listMarkdownFiles(rootDir);
  const hashes = new Map();
  for (const rel of files) hashes.set(rel, sha256(await readFile(path.join(rootDir, rel), 'utf-8')));
  return hashes;
}

function numbersIn(text) {
  return (String(text ?? '').match(/\b\d+(?:[.,]\d+)?\s*%?\b/g) ?? []).map(item => item.trim());
}

/**
 * Run every deterministic check on `vaultDir` without writing a single byte.
 */
export async function checkVault(vaultDir, options = {}) {
  const root = path.resolve(String(vaultDir ?? ''));
  const before = await fingerprintAll(root);
  const notes = [];
  const byPath = new Map();

  for (const [rel, hash] of before) {
    const raw = await readFile(path.join(root, rel), 'utf-8');
    const { block, body, fm } = splitFrontmatter(raw);
    const sources = parseSources(block);
    const note = { path: rel, hash, raw, block, body, fm, sources };
    notes.push(note);
    byPath.set(rel, note);
  }

  const report = {
    vault: root,
    mode: 'deterministic',
    llmKeyPresent: Boolean(process.env.ANTHROPIC_API_KEY || process.env.OPENAI_API_KEY || process.env.WIKI_FORGE_LLM_API_KEY),
    note_count: notes.length,
    anchors_valid: 0,
    anchors_broken: [],
    anchors_missing: [],
    changed_sources: [],
    conflicts: [],
    claims_without_proof: [],
    bytes_modified: 0,
    ok: true,
  };

  const resourceCache = new Map();
  async function loadResource(resource) {
    if (resourceCache.has(resource)) return resourceCache.get(resource);
    const target = path.resolve(root, resource);
    const inside = path.relative(root, target);
    if (inside.startsWith('..') || path.isAbsolute(inside)) {
      resourceCache.set(resource, null);
      return null;
    }
    try {
      const content = await readFile(target, 'utf-8');
      const value = { content, sha256: sha256(content), lines: content.split(/\r?\n/) };
      resourceCache.set(resource, value);
      return value;
    } catch {
      resourceCache.set(resource, null);
      return null;
    }
  }

  const claimSteps = [];

  for (const note of notes) {
    // Only OKF notes declare verifiable claims. Ordinary Obsidian notes are
    // still scanned for anchors and conflicts, but their bullets are prose.
    const isOkf = Boolean(note.block) && (
      Boolean(note.fm.okf_version)
      || note.fm.type === 'Note'
      || Boolean(note.fm.claim_support)
      || ['stable', 'draft', 'needs_review', 'conflict'].includes(note.fm.status)
      || note.sources.some(ref => Boolean(ref.id))
    );
    const sourceById = new Map(note.sources.map(ref => [ref.id, ref]));
    const anchorLines = new Map();
    for (const match of note.body.matchAll(ANCHOR_RE)) {
      const lineCount = note.body.slice(0, match.index).split(/\r?\n/).length;
      anchorLines.set(lineCount, {
        raw: match[0], sourceId: match[1].trim(),
        startLine: Number(match[2]), endLine: Number(match[3] ?? match[2]),
      });
    }

    for (const ref of note.sources) {
      if (!ref.resource) {
        report.anchors_missing.push({ note: note.path, sourceId: ref.id, detail: 'risorsa sorgente non dichiarata', line: 1 });
        continue;
      }
      const loaded = await loadResource(ref.resource);
      if (!loaded) {
        report.anchors_missing.push({ note: note.path, sourceId: ref.id, detail: `file sorgente assente: ${ref.resource}`, line: 1 });
      } else if (ref.sha256 && ref.sha256 !== loaded.sha256) {
        report.changed_sources.push({
          note: note.path, sourceId: ref.id, resource: ref.resource,
          declared_sha256: ref.sha256, current_sha256: loaded.sha256,
        });
      }
    }

    const noteLines = note.body.split(/\r?\n/);
    for (const [index, line] of noteLines.entries()) {
      const lineNo = index + 1;
      const isClaim = /^\s*(?:[-*+]\s+|\d+\.\s+)/.test(line);
      const anchor = anchorLines.get(lineNo);
      if (!isClaim) continue;
      if (!anchor) {
        if (isOkf) {
          report.claims_without_proof.push({ note: note.path, line: lineNo, claim: line.replace(/^\s*(?:[-*+]\s+|\d+\.\s+)/, '').trim() });
        }
        continue;
      }
      const ref = sourceById.get(anchor.sourceId);
      if (!ref?.resource) {
        report.anchors_missing.push({ note: note.path, sourceId: anchor.sourceId, anchor: anchor.raw, line: lineNo, detail: 'id sorgente assente nel frontmatter' });
        continue;
      }
      const loaded = await loadResource(ref.resource);
      if (!loaded) {
        report.anchors_missing.push({ note: note.path, sourceId: anchor.sourceId, anchor: anchor.raw, line: lineNo, detail: `file sorgente assente: ${ref.resource}` });
        continue;
      }
      const stepLines = loaded.lines.slice(anchor.startLine - 1, anchor.endLine);
      const citedText = stepLines.join('\n').trim();
      const invalidRange = anchor.startLine < 1 || anchor.endLine < anchor.startLine || anchor.endLine > loaded.lines.length;
      if (invalidRange || !citedText) {
        report.anchors_broken.push({ note: note.path, line: lineNo, anchor: anchor.raw, detail: 'intervallo righe fuori range o passo vuoto' });
        continue;
      }
      if (ref.sha256 && ref.sha256 !== loaded.sha256) {
        report.anchors_broken.push({ note: note.path, line: lineNo, anchor: anchor.raw, detail: 'sha256 della fonte cambiato; ricontrollare il passo' });
        continue;
      }
      report.anchors_valid += 1;
      const claim = line.replace(/^\s*(?:[-*+]\s+|\d+\.\s+)/, '').replace(anchor.raw, '').trim();
      claimSteps.push({
        id: `${note.path}:${lineNo}`, note: note.path, claim, citedText,
        anchor: anchor.raw, source: ref.resource, startLine: anchor.startLine, endLine: anchor.endLine,
        sha256: sha256(citedText),
      });
    }

    if (note.fm.status === 'needs_review' || note.fm.status === 'conflict' || note.fm.claim_support === 'unsupported') {
      report.conflicts.push({ note: note.path, detail: `status: ${note.fm.status ?? note.fm.claim_support}`, left: '', right: '' });
    }
  }

  // Deterministic candidate conflicts: anchored steps sharing ≥2 terms with
  // different quantities, or opposite polarity ("abilitato" vs "disabilitato").
  const polarity = [
    ['abilitato', 'disabilitato'],
    ['obbligatorio', 'facoltativo'],
    ['approvato', 'rifiutato'],
    ['aumenta', 'riduce'],
  ];
  const seenPairs = new Set();
  for (let i = 0; i < claimSteps.length; i += 1) {
    for (let j = i + 1; j < claimSteps.length; j += 1) {
      const a = claimSteps[i];
      const b = claimSteps[j];
      if (a.note === b.note) continue;
      const key = [a.id, b.id].sort().join('__');
      if (seenPairs.has(key)) continue;
      const termsA = new Set([...tokenize(a.claim), ...tokenize(a.citedText)]);
      const termsB = new Set([...tokenize(b.claim), ...tokenize(b.citedText)]);
      const shared = [...termsA].filter(term => termsB.has(term));
      if (shared.length < 2) continue;
      const numsA = numbersIn(a.citedText);
      const numsB = numbersIn(b.citedText);
      const differentNumbers = numsA.length > 0 && numsB.length > 0 && numsA[0] !== numsB[0];
      const opposite = polarity.some(([yes, no]) =>
        (a.citedText.toLowerCase().includes(yes) && b.citedText.toLowerCase().includes(no))
        || (a.citedText.toLowerCase().includes(no) && b.citedText.toLowerCase().includes(yes)));
      if (differentNumbers || opposite) {
        seenPairs.add(key);
        report.conflicts.push({
          note: a.note, other: b.note, sharedTerms: shared,
          detail: differentNumbers ? `quantità diverse (${numsA[0]} vs ${numsB[0]})` : 'polarità opposta',
          left: `${a.anchor} ${a.citedText}`, right: `${b.anchor} ${b.citedText}`,
        });
      }
    }
  }

  const after = await fingerprintAll(root);
  report.bytes_modified = before.size === after.size
    ? [...before].reduce((count, [rel, hash]) => count + (after.get(rel) === hash ? 0 : 1), 0)
    : Math.abs(before.size - after.size) + [...before].reduce((count, [rel, hash]) => count + (after.get(rel) === hash ? 0 : 1), 0);

  const issues = report.anchors_broken.length + report.anchors_missing.length
    + report.claims_without_proof.length + report.changed_sources.length + report.conflicts.length;
  report.ok = issues === 0 && report.bytes_modified === 0;
  report.issue_count = issues;
  return report;
}

/** Human-readable report for CI logs. */
export function formatVaultReport(report) {
  const lines = [
    `wf check — ${report.note_count} note deterministiche, ${report.anchors_valid} ancore valide`,
    `  rotte/mancanti: ${report.anchors_broken.length}/${report.anchors_missing.length}`,
    `  fonti cambiate: ${report.changed_sources.length}`,
    `  conflitti candidati: ${report.conflicts.length}`,
    `  affermazioni senza prova: ${report.claims_without_proof.length}`,
    `  byte modificati: ${report.bytes_modified}`,
  ];
  for (const issue of [...report.anchors_broken, ...report.anchors_missing]) {
    lines.push(`  ✗ ${issue.note}:${issue.line ?? '?'} ${issue.anchor ?? issue.sourceId} — ${issue.detail}`);
  }
  for (const conflict of report.conflicts) {
    lines.push(`  ⚠ ${conflict.note} ↔ ${conflict.other ?? 'interno'}: ${conflict.detail}`);
    if (conflict.left && conflict.right) {
      lines.push(`      A: ${conflict.left}`);
      lines.push(`      B: ${conflict.right}`);
    }
  }
  lines.push(report.ok ? '✅ vault coerente' : '❌ problemi rilevati');
  return lines.join('\n');
}
