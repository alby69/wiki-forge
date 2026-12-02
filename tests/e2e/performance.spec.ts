import { test, expect } from '@playwright/test';
import { login } from './helpers';

// Phase 101b — UI performance budget on the test vault. Generous CI thresholds.
const LOGIN_TO_EDITOR_MS = 10_000;
const GRAPH_READY_MS = 6_000;

test('UI performance budget: editor ready quickly on test vault', async ({ page }) => {
  const start = Date.now();
  await login(page, true);
  await page.locator('#view-mode-editor').first().dispatchEvent('click').catch(() => {});
  await page.waitForSelector('#editor-root', { state: 'visible', timeout: LOGIN_TO_EDITOR_MS });
  const elapsed = Date.now() - start;
  expect(elapsed, `editor ready in ${elapsed}ms (budget ${LOGIN_TO_EDITOR_MS}ms)`).toBeLessThan(LOGIN_TO_EDITOR_MS);
});

test('UI performance budget: graph ready quickly', async ({ page }) => {
  await login(page, true);
  const start = Date.now();
  await page.locator('#view-mode-graph').first().dispatchEvent('click');
  await page.waitForSelector('#graph-root', { state: 'visible', timeout: GRAPH_READY_MS });
  const elapsed = Date.now() - start;
  expect(elapsed, `graph ready in ${elapsed}ms (budget ${GRAPH_READY_MS}ms)`).toBeLessThan(GRAPH_READY_MS);
});
