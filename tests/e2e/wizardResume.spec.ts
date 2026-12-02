import { test, expect } from '@playwright/test';
import { login } from './helpers';

async function openWizard(page: import('@playwright/test').Page): Promise<void> {
  await page.locator('[data-action-key="global:wizard"]').first().dispatchEvent('click');
  await page.waitForSelector('#onboarding-wizard-modal', { state: 'visible', timeout: 15_000 });
}

test('wizard resumes the correct step after a page reload', async ({ page }) => {
  await login(page, true);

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
