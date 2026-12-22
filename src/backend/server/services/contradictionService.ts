/**
 * Phase 119 — contradiction discovery between claims without explicit relations.
 *
 * Deterministic step extraction + candidate pairing (shared entities/terms),
 * injectable LLM judge with four fixed classes, side-by-side original steps,
 * and a human decision log. The judge is advisory: only a recorded human
 * decision is authoritative for the published precision/recall.
 */

import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { z } from 'zod';
import { parseCitationSources } from '@shared/domain/citations';
import { sha256Text } from './claimAnchoring';

export const VERDICTS = [
  'compatibili',
  'in conflitto',
  'superata da una fonte più recente',
  'non confrontabili',
] as const;
export type ContradictionVerdict = (typeof VERDICTS)[number];

export const HUMAN_DECISIONS = VERDICTS;
export type HumanDecision = ContradictionVerdict;

export const judgeVerdictSchema = z.object({
  verdict: z.enum(VERDICTS),
  rationale: z.string().trim().min(1),
});
export type JudgeVerdict = z.infer<typeof judgeVerdictSchema>;

export interface ClaimStep {
  id: string;
  noteId: string;
  noteTitle: string;
  notePath: string;
  claim: string;
  anchor: string;
  sourceId: string;
  resource: string;
  startLine: number;
  endLine: number;
  citedText: string;
  stepSha256: string;
  sourceDate?: string;
}

export interface CandidatePair {
  id: string;
  sharedTerms: string[];
  stepA: ClaimStep;
  stepB: ClaimStep;
}

export interface JudgeResult {
  pair: CandidatePair;
  verdict: JudgeVerdict;
  /** Side-by-side rendering of the two original steps for human review. */
  sideBySide: {
    left: { note: string; anchor: string; lines: string; step: string; sha256: string };
    right: { note: string; anchor: string; lines: string; step: string; sha256: string };
  };
}

export interface HumanDecisionEntry {
  pairId: string;
  decision: HumanDecision;
  reviewer: string;
  decidedAt: string;
  note?: string;
}

export interface ContradictionLlmClient {
  complete(params: { systemPrompt: string; userMessage: string }): Promise<string>;
}

const STOPWORDS = new Set([
  'la', 'il', 'lo', 'le', 'i', 'gli', 'un', 'una', 'dei', 'delle', 'del', 'della',
  'di', 'da', 'in', 'con', 'per', 'su', 'sul', 'sulla', 'che', 'e', 'o', 'a', 'al',
  'alla', 'ai', 'agli', 'alle', 'non', 'sono', 'è', 'nel', 'nella', 'nei', 'nelle',
  'questo', 'questa', 'quelli', 'quelle', 'come', 'dal', 'dalla', 'dei', 'anche',
  'the', 'a', 'an', 'of', 'to', 'in', 'and', 'or', 'for', 'on', 'with', 'is', 'are',
  'be', 'by', 'from', 'that', 'this', 'as', 'at', 'it', 'its', 'not', 'via',
]);

const EXPLICIT_RELATION_RE = /(in conflitto|contraddic|contraddizion|superata da|superseded|conflicts with|contradicts|inconsistent with)/i;

export function tokenizeTerms(value: string): string[] {
  return Array.from(new Set(
    (String(value ?? '').toLowerCase().match(/[^\W_]+/gu) ?? [])
      .filter(token => token.length > 2 && !STOPWORDS.has(token) && !/^\d+$/.test(token)),
  ));
}

/** Extract anchored claim lines from a wiki note and resolve their source steps. */
export function extractClaimSteps(
  notes: Array<{ id: string; title: string; path: string; content: string }>,
  resolveSource: (resource: string) => Promise<{ content: string; date?: string } | null>,
): Promise<ClaimStep[]> {
  return (async () => {
    const steps: ClaimStep[] = [];
    for (const note of notes) {
      const fmMatch = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(note.content);
      const sources = new Map(parseCitationSources(fmMatch?.[1] ?? '').map(ref => [ref.id, ref]));
      const body = note.content.slice(fmMatch?.[0].length ?? 0);
      const lines = body.split(/\r?\n/);
      for (const [index, line] of lines.entries()) {
        if (!/^\s*(?:[-*+]\s+|\d+\.\s+)/.test(line)) continue;
        const anchorMatch = /\[\^src:([^\]#]+)#L(\d+)(?:-L(\d+))?\]/.exec(line);
        if (!anchorMatch) continue;
        const sourceId = anchorMatch[1].trim();
        const startLine = Number(anchorMatch[2]);
        const endLine = anchorMatch[3] ? Number(anchorMatch[3]) : startLine;
        const rawAnchor = anchorMatch[0];
        const sourceRef = sources.get(sourceId);
        if (!sourceRef?.resource) continue;
        const resolved = await resolveSource(sourceRef.resource);
        if (!resolved) continue;
        const sourceLines = resolved.content.split(/\r?\n/);
        const citedText = sourceLines.slice(startLine - 1, endLine).join('\n').trim();
        if (!citedText) continue;
        const claim = line.replace(/^\s*(?:[-*+]\s+|\d+\.\s+)/, '').replace(rawAnchor, '').trim();
        steps.push({
          id: `${note.id}:${index + 1}`,
          noteId: note.id,
          noteTitle: note.title,
          notePath: note.path,
          claim,
          anchor: rawAnchor,
          sourceId,
          resource: sourceRef.resource,
          startLine,
          endLine,
          citedText,
          stepSha256: sha256Text(citedText),
          sourceDate: resolved.date,
        });
      }
    }
    return steps;
  })();
}

/**
 * Pair steps from different notes sharing at least two significant terms or an
 * entity; exclude pairs whose text already declares an explicit relation.
 */
export function selectCandidatePairs(steps: ClaimStep[], minSharedTerms = 2): CandidatePair[] {
  const termSets = steps.map(step => new Set([
    ...tokenizeTerms(step.claim),
    ...tokenizeTerms(step.citedText),
  ]));
  const pairs: CandidatePair[] = [];
  for (let i = 0; i < steps.length; i += 1) {
    for (let j = i + 1; j < steps.length; j += 1) {
      const a = steps[i];
      const b = steps[j];
      if (a.noteId === b.noteId) continue;
      if (EXPLICIT_RELATION_RE.test(`${a.claim} ${b.claim} ${a.citedText} ${b.citedText}`)) continue;
      const shared = Array.from(termSets[i]).filter(term => termSets[j].has(term)).sort();
      if (shared.length < minSharedTerms) continue;
      pairs.push({
        id: `${a.id}__${b.id}`,
        sharedTerms: shared,
        stepA: a,
        stepB: b,
      });
    }
  }
  return pairs.sort((x, y) => x.id.localeCompare(y.id));
}

export function renderSideBySide(pair: CandidatePair): JudgeResult['sideBySide'] {
  const render = (step: ClaimStep) => ({
    note: step.notePath,
    anchor: step.anchor,
    lines: `L${step.startLine}-L${step.endLine}`,
    step: `${step.claim}\n[fonte: ${step.resource}]\n${step.citedText}`,
    sha256: step.stepSha256,
  });
  return { left: render(pair.stepA), right: render(pair.stepB) };
}

export function buildJudgePrompt(pair: CandidatePair): { systemPrompt: string; userMessage: string } {
  const both = renderSideBySide(pair);
  return {
    systemPrompt: [
      'Sei un giudice di contraddizioni tra affermazioni documentate.',
      'Classifica esattamente una delle quattro categorie: "compatibili", "in conflitto",',
      '"superata da una fonte più recente", "non confrontabili".',
      'Non inventare relazioni: se i due passi parlano di aspetti diversi, scegli "non confrontabili".',
      'Rispondi SOLO con JSON: {"verdict":"...","rationale":"..."}.',
    ].join('\n'),
    userMessage: JSON.stringify({
      pairId: pair.id,
      sharedTerms: pair.sharedTerms,
      passo_1: both.left,
      passo_2: both.right,
      data_fonte_1: pair.stepA.sourceDate ?? null,
      data_fonte_2: pair.stepB.sourceDate ?? null,
    }, null, 2),
  };
}

/** Advisory LLM classification; returns null on malformed output. */
export async function judgeCandidatePair(
  pair: CandidatePair,
  llm: ContradictionLlmClient,
): Promise<JudgeResult | null> {
  const { systemPrompt, userMessage } = buildJudgePrompt(pair);
  const raw = await llm.complete({ systemPrompt, userMessage });
  const jsonMatch = /\{[\s\S]*\}/.exec(raw);
  if (!jsonMatch) return null;
  try {
    const parsed = judgeVerdictSchema.parse(JSON.parse(jsonMatch[0]));
    return { pair, verdict: parsed, sideBySide: renderSideBySide(pair) };
  } catch {
    return null;
  }
}

export function decisionsPath(projRoot: string): string {
  return path.join(projRoot, '.wiki-forge', 'contradictions', 'decisions.jsonl');
}

/** Append a human decision; never overwrite previous decisions. */
export async function recordHumanDecision(projRoot: string, entry: HumanDecisionEntry): Promise<string> {
  const target = decisionsPath(projRoot);
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.appendFile(target, `${JSON.stringify(entry)}\n`, 'utf-8');
  return target;
}

export async function readHumanDecisions(projRoot: string): Promise<HumanDecisionEntry[]> {
  try {
    return (await fs.readFile(decisionsPath(projRoot), 'utf-8'))
      .split('\n').map(line => line.trim()).filter(Boolean).map(line => JSON.parse(line) as HumanDecisionEntry);
  } catch {
    return [];
  }
}

export interface ClassificationMetrics {
  total: number;
  truePositives: number;
  falsePositives: number;
  falseNegatives: number;
  precision: number;
  recall: number;
  /** Count of annotated pairs with no explicit textual relation in either step. */
  implicitOnly: number;
}

/** Precision/recall on the human annotation sample, for `in conflitto`. */
export function classificationMetrics(
  annotations: Array<{ pairId: string; gold: HumanDecision; explicitRelation?: boolean }>,
  predictions: Array<{ pairId: string; verdict: ContradictionVerdict }>,
): ClassificationMetrics {
  const predicted = new Map(predictions.map(item => [item.pairId, item.verdict]));
  let truePositives = 0;
  let falsePositives = 0;
  let falseNegatives = 0;
  let implicitOnly = 0;
  for (const row of annotations) {
    if (!row.explicitRelation) implicitOnly += 1;
    const got = predicted.get(row.pairId);
    const expectedConflict = row.gold === 'in conflitto';
    const predictedConflict = got === 'in conflitto';
    if (expectedConflict && predictedConflict) truePositives += 1;
    else if (!expectedConflict && predictedConflict) falsePositives += 1;
    else if (expectedConflict && !predictedConflict) falseNegatives += 1;
  }
  const precision = truePositives + falsePositives === 0
    ? 1
    : Math.round((truePositives / (truePositives + falsePositives)) * 10000) / 10000;
  const recall = truePositives + falseNegatives === 0
    ? 1
    : Math.round((truePositives / (truePositives + falseNegatives)) * 10000) / 10000;
  return {
    total: annotations.length,
    truePositives,
    falsePositives,
    falseNegatives,
    precision,
    recall,
    implicitOnly,
  };
}
