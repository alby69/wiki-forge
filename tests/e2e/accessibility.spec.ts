import { test, expect } from '@playwright/test';
import { login, expectNoSeriousAxeViolations } from './helpers';

test.describe('Phase 101b — WCAG 2.2 AA axe sweep', () => {
  test.beforeEach(async ({ page }) => {
    await login(page, true);
  });

  test('editor has no serious/critical axe violations', async ({ page }) => {
    const editorBtn = page.locator('#view-mode-editor').first();
    await expect(editorBtn).toBeVisible({ timeout: 15_000 });
    await editorBtn.click();
    // split also shows the editor; retry both until #editor-root becomes visible
    const splitBtn = page.locator('#view-mode-split').first();
    if (!(await page.locator('#editor-root').isVisible().catch(() => false))) {
      await splitBtn.dispatchEvent('click').catch(() => {});
    }
    await page.waitForSelector('#editor-root', { state: 'visible', timeout: 15_000 });
    await expectNoSeriousAxeViolations(page);
  });

  test('Review Studio has no serious/critical axe violations', async ({ page }) => {
    // Review Studio needs a selected note (`openReviewStudio` returns without one).
    await page.locator('.tree-file').first().click({ force: true }).catch(() => {});
    const reviewBtn = page.locator('[data-action-key="global:review"]').first();
    await reviewBtn.dispatchEvent('click');
    await page.waitForSelector('.wf-rs-overlay', { timeout: 15_000 });
    await page.waitForSelector('.wf-rs-overlay .wf-rs-tab', { timeout: 15_000 });
    await page.waitForTimeout(200);
    await expectNoSeriousAxeViolations(page, '.wf-rs-overlay');
  });

  test('Study Studio has no serious/critical axe violations', async ({ page }) => {
    await page.locator('[data-action-key="global:study"]').first().dispatchEvent('click');
    await page.waitForSelector('.wf-st-overlay', { timeout: 15_000 });
    await expectNoSeriousAxeViolations(page, '.wf-st-overlay');
  });

  test('Research Studio has no serious/critical axe violations', async ({ page }) => {
    await page.locator('[data-action-key="global:research"]').first().dispatchEvent('click');
    await page.waitForSelector('.wf-rq-overlay', { timeout: 15_000 });
    await expectNoSeriousAxeViolations(page, '.wf-rq-overlay');
  });

  test('Graph has no serious/critical axe violations', async ({ page }) => {
    await page.locator('#view-mode-graph').first().click();
    await page.waitForSelector('#graph-root', { state: 'visible', timeout: 15_000 });
    await expectNoSeriousAxeViolations(page, '#graph-root');
  });

  test('Settings has no serious/critical axe violations', async ({ page }) => {
    await page.locator('[data-action-key="global:config"]').first().dispatchEvent('click');
    await page.waitForSelector('#config-manager-modal', { state: 'visible', timeout: 15_000 });
    await expectNoSeriousAxeViolations(page, '#config-manager-modal');
  });
});
