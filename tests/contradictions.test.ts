import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import {
  buildJudgePrompt,
  classificationMetrics,
  extractClaimSteps,
  judgeCandidatePair,
  readHumanDecisions,
  recordHumanDecision,
  selectCandidatePairs,
  type ClaimStep,
} from '@backend/server/services/contradictionService';

const NOTES = [
  {
    id: 'ai-act', title: 'AI Act', path: 'wiki/normativa/ai-act.md',
    content: `---\ntype: Note\ntitle: "AI Act"\nsources:\n  - id: src-ai\n    resource: raw/ai.md\n---\n\n# AI Act\n\n- La soglia di rischio è fissata al 70%. [^src:src-ai#L3-L3]\n`,
  },
  {
    id: 'quadro', title: 'Quadro normativo', path: 'wiki/normativa/quadro.md',
    content: `---\ntype: Note\ntitle: "Quadro normativo"\nsources:\n  - id: src-q\n    resource: raw/quadro.md\n---\n\n# Quadro\n\n- La soglia di rischio è fissata al 55%. [^src:src-q#L3-L3]\n`,
  },
];

const SOURCES: Record<string, string> = {
  'raw/ai.md': '# AI\n\nLa soglia di rischio è fissata al 70%.\n',
  'raw/quadro.md': '# Quadro\n\nLa soglia di rischio è fissata al 55%.\n',
};

describe('Phase 119 — contradiction discovery and human adjudication', () => {
  it('extracts anchored claim steps with real cited text and hashes', async () => {
    const steps = await extractClaimSteps(NOTES, async resource => ({
      content: SOURCES[resource], date: '2026-01-01',
    }));
    assert.equal(steps.length, 2);
    assert.equal(steps[0].citedText, 'La soglia di rischio è fissata al 70%.');
    assert.equal(steps[0].anchor, '[^src:src-ai#L3-L3]');
    assert.notEqual(steps[0].stepSha256, steps[1].stepSha256);
    assert.equal(steps[0].sourceDate, '2026-01-01');
  });

  it('pairs candidate claims by shared terms and excludes explicit relations', async () => {
    const steps = await extractClaimSteps(NOTES, async resource => ({ content: SOURCES[resource] }));
    const pairs = selectCandidatePairs(steps, 2);
    assert.equal(pairs.length, 1);
    assert.ok(pairs[0].sharedTerms.includes('soglia'));
    assert.ok(pairs[0].sharedTerms.includes('rischio'));

    const explicit: ClaimStep[] = [
      { ...steps[0], claim: 'La soglia di rischio è in conflitto con il quadro.' },
      steps[1],
    ];
    assert.equal(selectCandidatePairs(explicit, 2).length, 0);
  });

  it('uses a four-class LLM judge and shows the original steps side by side', async () => {
    const steps = await extractClaimSteps(NOTES, async resource => ({ content: SOURCES[resource] }));
    const [pair] = selectCandidatePairs(steps, 2);
    const prompt = buildJudgePrompt(pair);
    assert.match(prompt.systemPrompt, /compatibili/);
    assert.match(prompt.systemPrompt, /in conflitto/);
    assert.match(prompt.systemPrompt, /superata da una fonte più recente/);
    assert.match(prompt.systemPrompt, /non confrontabili/);
    assert.match(prompt.userMessage, /La soglia di rischio è fissata al 70%\./);
    assert.match(prompt.userMessage, /La soglia di rischio è fissata al 55%\./);

    const judged = await judgeCandidatePair(pair, {
      complete: async () => '{"verdict":"in conflitto","rationale":"valori numerici diversi"}',
    });
    assert.ok(judged);
    assert.equal(judged.verdict.verdict, 'in conflitto');
    assert.match(judged.sideBySide.left.step, /70%/);
    assert.match(judged.sideBySide.right.step, /55%/);
    assert.equal(await judgeCandidatePair(pair, { complete: async () => 'non valido' }), null);
  });

  it('records human decisions append-only and publishes precision/recall', async () => {
    const root = await fs.mkdtemp(path.join(process.cwd(), 'tmp-contradictions-'));
    try {
      await recordHumanDecision(root, {
        pairId: 'p1', decision: 'in conflitto', reviewer: 'human:ke', decidedAt: '2026-01-01T00:00:00Z',
      });
      await recordHumanDecision(root, {
        pairId: 'p2', decision: 'compatibili', reviewer: 'human:ke', decidedAt: '2026-01-01T00:00:01Z',
      });
      const decisions = await readHumanDecisions(root);
      assert.equal(decisions.length, 2);
      assert.equal(decisions[1].pairId, 'p2');

      const metrics = classificationMetrics([
        { pairId: 'p1', gold: 'in conflitto', explicitRelation: false },
        { pairId: 'p2', gold: 'compatibili', explicitRelation: false },
        { pairId: 'p3', gold: 'in conflitto', explicitRelation: false },
      ], [
        { pairId: 'p1', verdict: 'in conflitto' },
        { pairId: 'p2', verdict: 'in conflitto' },
        { pairId: 'p3', verdict: 'compatibili' },
      ]);
      assert.equal(metrics.implicitOnly, 3);
      assert.equal(metrics.precision, 0.5);
      assert.equal(metrics.recall, 0.5);
      assert.equal(metrics.falsePositives, 1);
    } finally {
      await fs.rm(root, { recursive: true, force: true });
    }
  });
});
