/**
 * Phase 116 — code-based claim anchoring at birth and source-drift relocation.
 *
 * The model supplies `{ testo, source_id, citazione_letterale }`; this module
 * searches the literal quote in the source file, computes exact line numbers
 * and SHA-256 hashes, and keeps a sidecar with the cited text and step hash.
 * When a source changes, the step is searched by its hash: a pure line shift
 * updates the anchor, any real change sets `needs_review`.
 */

import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { createHash } from 'node:crypto';
import { parseCitationAnchors, parseCitationSources } from '@shared/domain/citations';
import { atomicWriteFile } from '../safeFs';

export interface QuoteLocation {
  startLine: number;
  endLine: number;
  citedText: string;
  stepSha256: string;
}

export interface SidecarAnchor {
  raw: string;
  sourceId: string;
  startLine: number;
  endLine: number;
  citedText: string;
  stepSha256: string;
  sourceSha256?: string;
  status: 'valid' | 'unsupported' | 'needs_review';
}

export interface CitationSidecar {
  notePath: string;
  validatedAt: string;
  sha256OfNote: string;
  anchors: SidecarAnchor[];
  issues: Array<{ claim: string; sourceId: string; detail: string; suggestedLine: number }>;
}

export function sha256Text(content: string): string {
  return createHash('sha256').update(content, 'utf-8').digest('hex');
}

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

/**
 * Find a literal quote in the source and translate it into a 1-based inclusive
 * line span plus the sha256 of the exact step found.
 */
export function locateQuote(sourceContent: string, quote: string): QuoteLocation | null {
  const needle = quote.trim();
  if (!needle) return null;

  let index = sourceContent.indexOf(needle);
  let matched = needle;
  if (index === -1) {
    // Tolerate line wrapping / indentation differences, but never invent text:
    // the match is still taken verbatim from the source.
    const lines = sourceContent.split(/\r?\n/);
    const normalizedQuote = normalizeWhitespace(needle);
    const starts: number[] = [];
    let cumulative = 0;
    for (let i = 0; i < lines.length; i += 1) {
      starts.push(cumulative);
      cumulative += lines[i].length + 1;
    }
    for (let i = 0; i < lines.length; i += 1) {
      let joined = '';
      for (let j = i; j < Math.min(lines.length, i + 12); j += 1) {
        joined += (j === i ? '' : ' ') + normalizeWhitespace(lines[j]);
        if (normalizeWhitespace(joined).includes(normalizedQuote)) {
          const startLine = i + 1;
          const endLine = j + 1;
          const slice = lines.slice(i, endLine).join('\n');
          const at = normalizeWhitespace(slice).indexOf(normalizedQuote);
          if (at >= 0) {
            return {
              startLine,
              endLine,
              citedText: slice,
              stepSha256: sha256Text(normalizeWhitespace(slice)),
            };
          }
        }
      }
      void starts;
    }
    return null;
  }

  matched = sourceContent.slice(index, index + needle.length);
  const before = sourceContent.slice(0, index);
  const startLine = before.split(/\r?\n/).length;
  const endLine = startLine + matched.split(/\r?\n/).length - 1;
  return {
    startLine,
    endLine,
    citedText: matched,
    stepSha256: sha256Text(normalizedQuoteStep(matched)),
  };
}

function normalizedQuoteStep(text: string): string {
  return normalizeWhitespace(text);
}

/**
 * Search a changed source for a previously anchored step. Returns new line
 * numbers only when the exact step (hash or literal text) still exists;
 * otherwise `null` and the caller must set `needs_review`.
 */
export function relocateStep(
  sourceContent: string,
  citedText: string,
  stepSha256: string,
): QuoteLocation | null {
  const lines = sourceContent.split(/\r?\n/);
  const exact = locateQuote(sourceContent, citedText);
  if (exact && exact.stepSha256 === stepSha256) return exact;

  // Hash-based search over windows of up to 12 lines (identifies a moved step
  // whose surrounding whitespace or indentation changed).
  for (let i = 0; i < lines.length; i += 1) {
    let accumulated = '';
    for (let j = i; j < Math.min(lines.length, i + 12); j += 1) {
      accumulated += (j === i ? '' : '\n') + lines[j];
      if (sha256Text(normalizedQuoteStep(accumulated)) === stepSha256) {
        return {
          startLine: i + 1,
          endLine: j + 1,
          citedText: accumulated,
          stepSha256,
        };
      }
    }
  }
  return exact;
}

export function formatAnchor(sourceId: string, startLine: number, endLine: number): string {
  return `[^src:${sourceId}#L${startLine}-L${endLine}]`;
}

export function sidecarPathFor(projRoot: string, notePath: string): string {
  const stem = path.basename(notePath, '.md').replace(/\.md$/i, '');
  return path.join(projRoot, '.wiki-forge', 'citations', `${stem}.json`);
}

export async function writeCitationSidecar(projRoot: string, notePath: string, sidecar: CitationSidecar): Promise<string> {
  const target = sidecarPathFor(projRoot, notePath);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await atomicWriteFile(target, `${JSON.stringify(sidecar, null, 2)}\n`, 'utf-8');
  return target;
}

export async function readCitationSidecar(projRoot: string, notePath: string): Promise<CitationSidecar | null> {
  try {
    return JSON.parse(await fs.readFile(sidecarPathFor(projRoot, notePath), 'utf-8')) as CitationSidecar;
  } catch {
    return null;
  }
}

function setFrontmatterStatus(content: string, status: string): string {
  const match = /^(---\r?\n)([\s\S]*?)(\r?\n---\r?\n?)/.exec(content);
  if (!match) return `---\nstatus: ${status}\n---\n\n${content}`;
  if (/^status[ \t]*:/m.test(match[2])) {
    const block = match[2].replace(/^status[ \t]*:[ \t]*.*$/m, `status: ${status}`);
    return `${match[1]}${block}${match[3]}${content.slice(match[0].length)}`;
  }
  return `${match[1]}${match[2]}\nstatus: ${status}${match[3]}${content.slice(match[0].length)}`;
}

export interface DriftReport {
  notePath: string;
  moved: number;
  needsReview: number;
  unchanged: number;
  sidecarPath: string | null;
}

/**
 * Reconcile the anchors of a note against their current source bytes:
 *  - source unchanged -> no action;
 *  - step moved to different lines -> rewrite only the line numbers;
 *  - step missing/changed -> mark `needs_review` on the note and sidecar.
 */
export async function reconcileNoteAnchors(projRoot: string, noteAbsPath: string): Promise<DriftReport> {
  const notePath = path.relative(projRoot, noteAbsPath).replace(/\\/g, '/');
  const sidecar = await readCitationSidecar(projRoot, notePath);
  if (!sidecar || sidecar.anchors.length === 0) {
    return { notePath, moved: 0, needsReview: 0, unchanged: sidecar?.anchors.length ?? 0, sidecarPath: null };
  }

  const original = await fs.readFile(noteAbsPath, 'utf-8');
  const fmMatch = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(original);
  const refs = new Map(parseCitationSources(fmMatch?.[1] ?? '').map(ref => [ref.id, ref]));
  let content = original;
  let moved = 0;
  let needsReview = 0;
  let unchanged = 0;

  for (const anchor of sidecar.anchors) {
    const ref = refs.get(anchor.sourceId);
    if (!ref?.resource) {
      anchor.status = 'needs_review';
      needsReview += 1;
      continue;
    }
    const sourceAbs = path.resolve(projRoot, ref.resource);
    const inside = path.relative(projRoot, sourceAbs);
    if (inside.startsWith('..') || path.isAbsolute(inside)) {
      anchor.status = 'needs_review';
      needsReview += 1;
      continue;
    }
    let sourceContent: string;
    try {
      sourceContent = await fs.readFile(sourceAbs, 'utf-8');
    } catch {
      anchor.status = 'needs_review';
      needsReview += 1;
      continue;
    }
    const sourceSha = sha256Text(sourceContent);
    if (ref.sha256 && ref.sha256 === sourceSha) {
      anchor.status = 'valid';
      unchanged += 1;
      continue;
    }
    anchor.sourceSha256 = sourceSha;
    const located = relocateStep(sourceContent, anchor.citedText, anchor.stepSha256);
    if (!located) {
      anchor.status = 'needs_review';
      needsReview += 1;
      continue;
    }
    const nextAnchor = formatAnchor(anchor.sourceId, located.startLine, located.endLine);
    if (nextAnchor !== anchor.raw) {
      content = content.split(anchor.raw).join(nextAnchor);
      anchor.raw = nextAnchor;
      anchor.startLine = located.startLine;
      anchor.endLine = located.endLine;
      moved += 1;
    } else {
      unchanged += 1;
    }
    anchor.status = 'valid';
  }

  if (needsReview > 0) content = setFrontmatterStatus(content, 'needs_review');
  if (content !== original) await atomicWriteFile(noteAbsPath, content, 'utf-8');
  sidecar.anchors = sidecar.anchors.length
    ? sidecar.anchors
    : parseCitationAnchors(content).map(a => ({
        raw: a.raw, sourceId: a.sourceId, startLine: a.startLine, endLine: a.endLine,
        citedText: '', stepSha256: '', status: 'needs_review' as const,
      }));
  sidecar.validatedAt = new Date().toISOString();
  sidecar.sha256OfNote = sha256Text(content);
  const sidecarPath = await writeCitationSidecar(projRoot, notePath, sidecar);
  return { notePath, moved, needsReview, unchanged, sidecarPath };
}
