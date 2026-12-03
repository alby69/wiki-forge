import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  TREE_CHILD_PAGE_SIZE,
  paginateTreeItems,
} from '../src/frontend/core/utils/treePagination';

describe('Phase 102 — tree pagination', () => {
  it('renders only the first page and reports how many are hidden', () => {
    const items = Array.from({ length: 650 }, (_, i) => i);
    const page = paginateTreeItems(items, TREE_CHILD_PAGE_SIZE);
    assert.equal(page.items.length, TREE_CHILD_PAGE_SIZE);
    assert.equal(page.items[0], 0);
    assert.equal(page.hidden, 650 - TREE_CHILD_PAGE_SIZE);
    assert.equal(page.hasMore, true);
    assert.equal(page.nextLimit, TREE_CHILD_PAGE_SIZE * 2);
  });

  it('advances by one page and stops at the total', () => {
    const items = Array.from({ length: 450 }, (_, i) => i);
    const second = paginateTreeItems(items, 400);
    assert.equal(second.items.length, 400);
    assert.equal(second.hidden, 50);
    assert.equal(second.hasMore, true);
    assert.equal(second.nextLimit, 450);

    const third = paginateTreeItems(items, second.nextLimit);
    assert.equal(third.items.length, 450);
    assert.equal(third.hidden, 0);
    assert.equal(third.hasMore, false);
  });

  it('renders an empty/small folder without a show-more row', () => {
    const empty = paginateTreeItems([], 200);
    assert.deepEqual(empty.items, []);
    assert.equal(empty.hidden, 0);
    assert.equal(empty.hasMore, false);
    assert.equal(paginateTreeItems(['a', 'b'], 200).hasMore, false);
  });

  it('sanitises invalid limits', () => {
    const page = paginateTreeItems([1, 2, 3], Number.NaN, 0);
    assert.deepEqual(page.items, []);
    assert.equal(page.hidden, 3);
    assert.equal(page.nextLimit, 1);
  });
});
