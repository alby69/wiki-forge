import { test, expect } from '@playwright/test';
import { login } from './helpers';

async function openWizard(page: import('@playwright/test').Page): Promise<void> {
  await page.locator('[data-action-key="global:wizard"]').first().dispatchEvent('click');
  await page.waitForSelector('#onboarding-wizard-modal', { state: 'visible', timeout: 15_000 });
}

/**
 * Reset wizard progress to step 1. Resume state is server-backed and the
 * config PUT deep-merges, so deleting `wizard` is not enough: without an
 * explicit step reset the test resumes at step 2/3 on the second
 * `npm run verify` and fails.
 */
async function resetWizardState(page: import('@playwright/test').Page): Promise<void> {
  await page.evaluate(async () => {
    try {
      const projectId = localStorage.getItem('wiki-forge:active-project') || 'default';
      const token = localStorage.getItem('wiki-forge:auth-token') || '';
      const headers: Record<string, string> = { 'content-type': 'application/json' };
      if (token) headers.authorization = `Bearer ${token}`;
      await fetch(`/api/projects/${encodeURIComponent(projectId)}/config`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ wizard: { currentStep: 1, selectedPack: '' } }),
      });
    } catch {
      // best effort: the assertion below still catches a non-fresh wizard
    }
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith('wf.wizard.')) localStorage.removeItem(key);
    }
  });
}

test.afterEach(async ({ page }) => {
  await resetWizardState(page).catch(() => {});
});

test('wizard resumes the correct step after a page reload', async ({ page }) => {
  await login(page, true);
  await resetWizardState(page);

  await openWizard(page);
  await expect(page.locator('#onboarding-wizard-modal')).toContainText('Step 1 di 3');

  await page.locator('#wizard-next-btn').click();
  await expect(page.locator('#onboarding-wizard-modal')).toContainText('Step 2 di 3');

  // Allow server-side persistence to flush, then reload mid-wizard.
  await page.waitForTimeout(700);
  await page.reload();
  await page.waitForSelector('#app, body', { timeout: 15_000 }).catch(() => {});

  const overlay = page.locator('[data-role="login-overlay"]');
  if (await overlay.isVisible().catch(() => false)) {
    await page.locator('[data-role="login-username"]').fill('e2e-admin');
    await page.locator('[data-role="login-password"]').fill('E2EPassword!2026');
    await page.locator('[data-role="login-submit"]').click();
    await expect(overlay).toBeHidden();
  }

  await openWizard(page);
  await expect(page.locator('#onboarding-wizard-modal')).toContainText('Step 2 di 3');
});
