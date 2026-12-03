/**
 * Phase 102 — windowed rendering for the note tree.
 *
 * The sidebar can hold tens of thousands of notes. Rendering every child of an
 * expanded folder at once blocks the main thread and creates an enormous DOM.
 * We render a fixed-size page per folder and expose a "show more" row that
 * increases the limit. State is kept per folder by the caller.
 */

export const TREE_CHILD_PAGE_SIZE = 200;

export interface TreePage<T> {
  /** Items to render for the current limit. */
  items: T[];
  /** How many items are still hidden after `items`. */
  hidden: number;
  /** Limit to store after the user asks for more. */
  nextLimit: number;
  /** True when a "show more" row must be rendered. */
  hasMore: boolean;
}

export function paginateTreeItems<T>(
  items: readonly T[],
  limit: number,
  pageSize: number = TREE_CHILD_PAGE_SIZE,
): TreePage<T> {
  const safeLimit = Math.max(0, Math.floor(Number.isFinite(limit) ? limit : 0));
  const step = Math.max(1, Math.floor(Number.isFinite(pageSize) ? pageSize : TREE_CHILD_PAGE_SIZE));
  const visible = items.slice(0, safeLimit);
  const hidden = Math.max(0, items.length - visible.length);
  return {
    items: visible,
    hidden,
    nextLimit: Math.min(items.length, safeLimit + step),
    hasMore: hidden > 0,
  };
}
