/**
 * Phase 118 — honest end-to-end evaluation of the answers pipeline.
 *
 * In CI the recorded model responses from `tests/eval/answers.jsonl` are
 * replayed; at night, when a live judge client is supplied alongside
 * `WIKI_FORGE_EVAL_LIVE`, the same pipeline calls a real model. Every claim
 * is anchored by CODE against the cited source step, never trusted from the
 * model, and compared with the hand-annotated support sample.
 */

import { evaluateCitations, type CitationSourceRef } from '@shared/domain/citations';
import { defaultRetriever, type Retriever } from '../retrieval/retrieverPort';
import { locateQuote } from './claimAnchoring';
import { tokenizeTerms } from './contradictionService';

export interface EvalCorpusNote {
  id: string;
  title: string;
  path: string;
  content: string;
  tags?: string[];
  links?: string[];
}

export interface RecordedAnswer {
  id: string;
  question: string;
  claim: string;
  gold: string[];
  sources: Array<{ id: string; resource: string }>;
  abstain: boolean;
  recorded?: {
    cited_source: string;
    cited_step: string;
    answer: string;
    /** Hand annotation: supported | partial | unsupported */
    support: 'supported' | 'partial' | 'unsupported';
    rationale?: string;
  };
}

export interface AnswerPipelineMetrics {
  answer_count: number;
  recorded_count: number;
  live_count: number;
  pipeline_recall_at_5: number;
  valid_anchors: number;
  truly_supported: number;
  support_agreement: number;
  lost_sources: number;
  false_positives: number;
}

export function ratio(value: number, total: number): number {
  return total === 0 ? 1 : Math.round((value / total) * 10000) / 10000;
}

/**
 * Deterministic lexical support check: fraction of distinctive claim terms
 * present in the cited step. Advisory only; compared with human annotations.
 */
export function classifySupport(claim: string, citedStep: string): 'supported' | 'partial' | 'unsupported' {
  const claimTerms = tokenizeTerms(claim);
  const stepTerms = new Set(tokenizeTerms(citedStep));
  if (claimTerms.length === 0) return 'unsupported';
  const covered = claimTerms.filter(term => stepTerms.has(term)).length / claimTerms.length;
  if (covered >= 0.75) return 'supported';
  if (covered >= 0.4) return 'partial';
  return 'unsupported';
}

export interface AnswerPipelineOptions {
  corpus: EvalCorpusNote[];
  rows: RecordedAnswer[];
  goldQuestions: Array<{ id: string; question: string; relevant: string[]; abstain: boolean }>;
  retriever?: Retriever;
  /** Optional live model used only when live execution is explicitly enabled. */
  liveJudge?: {
    complete(params: { systemPrompt: string; userMessage: string }): Promise<string>;
  };
}

/** Run retrieval + recorded/live answer + code-based anchoring over the eval set. */
export async function runAnswerPipeline(options: AnswerPipelineOptions): Promise<AnswerPipelineMetrics> {
  const { corpus, rows, goldQuestions, retriever = defaultRetriever, liveJudge } = options;
  const byId = new Map(corpus.map(note => [note.id, note]));
  const goldByQuestion = new Map(goldQuestions.map(row => [row.question, row]));
  const retrievable = corpus.map(note => ({
    id: note.id,
    title: note.title,
    content: note.content,
    path: note.path,
    folder: note.path.split('/')[0] || 'general',
    tags: note.tags ?? [],
    frontmatter: {},
    outboundLinks: note.links ?? [],
    backlinks: [],
  }));

  let recallHits = 0;
  let recallTotal = 0;
  let lost = 0;
  let validAnchors = 0;
  let trulySupported = 0;
  let agreement = 0;
  let falsePositives = 0;
  let annotated = 0;
  let recordedCount = 0;
  let liveCount = 0;

  for (const row of rows) {
    const gold = goldByQuestion.get(row.question);
    const relevant = new Set(gold?.relevant ?? row.gold ?? []);
    const hits = await retriever.retrieve(row.question, retrievable, { limit: 5 });
    const hitIds = new Set(hits.map(hit => hit.id));
    if (relevant.size > 0) {
      recallTotal += relevant.size;
      for (const id of relevant) if (hitIds.has(id)) recallHits += 1;
      for (const id of relevant) if (!hitIds.has(id) && !(row.sources ?? []).some(s => s.id === id)) lost += 1;
    }

    if (row.abstain) {
      if (hits.length === 0) validAnchors += 1;
      continue;
    }

    let response = row.recorded;
    if (liveJudge) {
      liveCount += 1;
      const raw = await liveJudge.complete({
        systemPrompt: 'Answer ONLY with JSON {"cited_source","cited_step","answer"}; cited_step must be copied verbatim from a corpus note.',
        userMessage: JSON.stringify({ question: row.question, retrieved: hits, corpus: corpus.slice(0, 30) }),
      });
      try {
        const parsed = JSON.parse(/\{[\s\S]*\}/.exec(raw)?.[0] ?? '{}');
        response = {
          cited_source: String(parsed.cited_source ?? ''),
          cited_step: String(parsed.cited_step ?? ''),
          answer: String(parsed.answer ?? row.claim),
          support: row.recorded?.support ?? 'partial',
        };
      } catch {
        response = undefined;
      }
    } else {
      recordedCount += 1;
    }

    if (!response) continue;
    const note = byId.get(response.cited_source);
    if (!note) continue;
    const located = locateQuote(note.content, response.cited_step);
    if (!located) continue;

    const startLine = located.startLine;
    const endLine = located.endLine;
    const body = `${response.answer || row.claim} [^src:${response.cited_source}#L${startLine}-L${endLine}]`;
    const sources: CitationSourceRef[] = [{ id: response.cited_source, resource: note.path }];
    const report = evaluateCitations(body, sources, sourceId => {
      const sourceNote = byId.get(sourceId);
      return sourceNote
        ? { exists: true, lineCount: Math.max(1, sourceNote.content.split(/\r?\n/).length) }
        : null;
    });
    if (report.ok && report.anchors >= 1) validAnchors += 1;

    if (row.recorded) {
      annotated += 1;
      if (row.recorded.support !== 'unsupported') trulySupported += 1;
      const predicted = classifySupport(response.answer || row.claim, located.citedText);
      const agreementRank = { supported: 2, partial: 1, unsupported: 0 };
      if (Math.abs(agreementRank[predicted] - agreementRank[row.recorded.support]) <= 1) agreement += 1;
      if (predicted !== 'unsupported' && row.recorded.support === 'unsupported') falsePositives += 1;
    }
  }

  return {
    answer_count: rows.length,
    recorded_count: recordedCount,
    live_count: liveCount,
    pipeline_recall_at_5: ratio(recallHits, recallTotal),
    valid_anchors: ratio(validAnchors, rows.length),
    truly_supported: ratio(trulySupported, annotated),
    support_agreement: ratio(agreement, annotated),
    lost_sources: ratio(lost, Math.max(1, recallTotal)),
    false_positives: ratio(falsePositives, annotated),
  };
}
