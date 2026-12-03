/**
 * Phase 102 — render budget helpers for the force graph.
 *
 * The graph keeps every node in memory (the backend DTO is the source of
 * truth), but the canvas does not need to paint every label on every frame.
 * On large vaults labels are drawn only when the user zooms in, which keeps
 * the per-frame cost bounded without hiding any node.
 */

export const GRAPH_LABEL_CULL_NODE_COUNT = 800;
export const GRAPH_LABEL_ZOOM_THRESHOLD = 1.25;
export const MAX_GRAPH_TEXT_ALTERNATIVE_NODES = 500;

export function shouldDrawGraphLabel(
  nodeCount: number,
  globalScale: number,
  active: boolean,
): boolean {
  if (active) return true;
  if (nodeCount <= GRAPH_LABEL_CULL_NODE_COUNT) return true;
  return globalScale >= GRAPH_LABEL_ZOOM_THRESHOLD;
}

export interface WindowedItems<T> {
  items: T[];
  hidden: number;
}

/** Slice a list for a bounded DOM (e.g. the accessible graph text list). */
export function windowItems<T>(items: readonly T[], max: number): WindowedItems<T> {
  const safeMax = Math.max(0, Math.floor(Number.isFinite(max) ? max : 0));
  const visible = items.slice(0, safeMax);
  return { items: visible, hidden: Math.max(0, items.length - visible.length) };
}
