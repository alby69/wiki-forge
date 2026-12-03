import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  GRAPH_LABEL_CULL_NODE_COUNT,
  GRAPH_LABEL_ZOOM_THRESHOLD,
  MAX_GRAPH_TEXT_ALTERNATIVE_NODES,
  shouldDrawGraphLabel,
  windowItems,
} from '../src/frontend/core/utils/graphRendering';

describe('Phase 102 — graph render budget', () => {
  it('keeps labels on small graphs at any zoom', () => {
    assert.equal(shouldDrawGraphLabel(100, 0.3, false), true);
    assert.equal(shouldDrawGraphLabel(GRAPH_LABEL_CULL_NODE_COUNT, 0.3, false), true);
  });

  it('culls labels on large graphs until the user zooms in', () => {
    const count = GRAPH_LABEL_CULL_NODE_COUNT + 1;
    assert.equal(shouldDrawGraphLabel(count, 1, false), false);
    assert.equal(shouldDrawGraphLabel(count, GRAPH_LABEL_ZOOM_THRESHOLD, false), true);
  });

  it('never culls the active node', () => {
    assert.equal(shouldDrawGraphLabel(50_000, 0.2, true), true);
  });

  it('windows the accessible text alternative and reports the remainder', () => {
    const nodes = Array.from({ length: MAX_GRAPH_TEXT_ALTERNATIVE_NODES + 25 }, (_, i) => i);
    const window = windowItems(nodes, MAX_GRAPH_TEXT_ALTERNATIVE_NODES);
    assert.equal(window.items.length, MAX_GRAPH_TEXT_ALTERNATIVE_NODES);
    assert.equal(window.hidden, 25);
    assert.deepEqual(windowItems([1, 2], 10), { items: [1, 2], hidden: 0 });
  });
});
