/**
 * Phase 115/116/117 — validation of LLM compilation responses.
 *
 * The compiler accepts two shapes:
 *  1. A complete OKF Markdown article (YAML frontmatter + H1 + body + sources),
 *     optionally wrapped in a ```markdown ... ``` fence.
 *  2. A JSON operations document (Phase 117) containing `claims[]` where each
 *     claim has a literal quote that the code (never the model) locates in the
 *     source.
 *
 * Nothing in this module writes to disk: it is pure, injectable validation.
 */

import { z } from 'zod';
import { MarkdownParser } from './markdownParser';
import { parseCitationSources, type CitationSourceRef } from './citations';

export interface CompileValidationResult {
  ok: boolean;
  errors: string[];
  /** Markdown with fences stripped and leading prose removed. */
  markdown: string;
  frontmatter: Record<string, unknown>;
  title: string;
  body: string;
  sources: CitationSourceRef[];
}

export const claimSchema = z.object({
  testo: z.string().trim().min(1),
  source_id: z.string().trim().min(1),
  citazione_letterale: z.string().trim().min(3),
});

export const compileOperationSchema = z.object({
  op: z.enum(['create_note', 'add_claim', 'correct_claim', 'flag_conflict']).default('create_note'),
  title: z.string().trim().min(1).optional(),
  folder: z.string().trim().min(1).optional(),
  target_note: z.string().trim().min(1).optional(),
  claims: z.array(claimSchema).default([]),
  rationale: z.string().optional(),
  conflict_with: z.string().trim().optional(),
});

export const compileOperationsSchema = z.object({
  operations: z.array(compileOperationSchema).min(1),
});

export type ClaimInput = z.infer<typeof claimSchema>;
export type CompileOperation = z.infer<typeof compileOperationSchema>;
export type CompileOperations = z.infer<typeof compileOperationsSchema>;

/** Strip an optional ```markdown / ```md fence and leading chatter. */
export function extractMarkdownBlock(raw: string): string {
  const text = String(raw ?? '').trim();
  if (!text) return '';
  const fence = /```(?:markdown|md)?[ \t]*\r?\n([\s\S]*?)\r?\n```/i.exec(text);
  const inner = fence ? fence[1].trim() : text;
  const frontmatterStart = inner.search(/^---[ \t]*\r?\n/m);
  if (frontmatterStart > 0 && !inner.startsWith('---')) {
    return inner.slice(frontmatterStart).trim();
  }
  return inner;
}

/** Extract a JSON object from a plain or ```json fenced LLM response. */
export function extractJsonObject(raw: string): unknown | null {
  const text = String(raw ?? '').trim();
  if (!text) return null;
  const fenced = /```(?:json)?[ \t]*\r?\n([\s\S]*?)\r?\n```/i.exec(text);
  const candidates = [fenced ? fenced[1].trim() : text];
  if (!fenced) {
    const firstBrace = text.indexOf('{');
    const lastBrace = text.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      candidates.push(text.slice(firstBrace, lastBrace + 1));
    }
  }
  for (const candidate of candidates) {
    try {
      const value = JSON.parse(candidate) as unknown;
      if (value && typeof value === 'object' && !Array.isArray(value)) return value;
    } catch {
      // Try next candidate.
    }
  }
  return null;
}

/**
 * Validate an OKF article response: YAML frontmatter, H1 title, non-empty body
 * and at least one declared source. Returns actionable errors otherwise.
 */
export function validateCompiledNote(raw: string): CompileValidationResult {
  const markdown = extractMarkdownBlock(raw);
  const errors: string[] = [];
  const parser = new MarkdownParser();
  const parsed = parser.parseFrontmatter(markdown);
  const block = parsed.frontmatterRaw.replace(/^---\r?\n/, '').replace(/\r?\n---\r?\n?$/, '');
  const sources = parseCitationSources(block);
  const fm = parsed.frontmatter;
  const title = typeof fm.title === 'string' ? fm.title.trim() : '';
  const body = parsed.content.trim();

  if (!parsed.frontmatterRaw) errors.push('missing YAML frontmatter');
  if (!title) errors.push('missing frontmatter title');
  if (!/^#[ \t]+\S/m.test(body)) errors.push('missing H1 title in body');
  if (body.replace(/^#[^\n]*$/gm, '').trim().length < 20) errors.push('body too short');
  if (sources.length === 0) errors.push('missing sources[] in frontmatter');
  if (typeof fm.type !== 'string' || !fm.type.trim()) errors.push('missing OKF type');

  return {
    ok: errors.length === 0,
    errors,
    markdown,
    frontmatter: fm,
    title,
    body,
    sources,
  };
}

/** Validate a JSON `claims[]` operations response (Phase 116/117). */
export function parseCompileOperations(raw: string): CompileOperations | null {
  const value = extractJsonObject(raw);
  if (!value) return null;
  const result = compileOperationsSchema.safeParse(value);
  return result.success ? result.data : null;
}

function setHeaderField(block: string, key: string, value: string): string {
  const pattern = new RegExp(`^([ \\t]*)${key}[ \\t]*:[ \\t]*.*$`, 'm');
  const line = `${key}: ${value}`;
  return pattern.test(block) ? block.replace(pattern, `$1${line}`) : `${block}\n${line}`;
}

/**
 * Force draft + untrusted on every imported note, preserving all other
 * frontmatter keys byte-for-byte where possible.
 */
export function normalizeDraftNote(markdown: string, sourceLabel?: string): string {
  const parser = new MarkdownParser();
  const parsed = parser.parseFrontmatter(markdown);
  let block = parsed.frontmatterRaw.replace(/^---\r?\n/, '').replace(/\r?\n---\r?\n?$/, '');
  block = setHeaderField(block, 'status', 'draft');
  block = setHeaderField(block, 'trust', 'untrusted');
  if (sourceLabel && !/^sources[ \t]*:/m.test(block)) {
    block += `\nsources:\n  - id: ${sourceLabel}\n    resource: ${sourceLabel}\n`;
  }
  const body = parsed.content.trim();
  return `---\n${block.trim()}\n---\n\n${body}\n`;
}
