import { test, expect } from '@playwright/test';
import { login } from './helpers';

test('onboarding wizard is an aria-modal dialog with a working focus trap', async ({ page }) => {
  await login(page, true);
  await page.locator('[data-action-key="global:wizard"]').first().dispatchEvent('click');
  const modal = page.locator('#onboarding-wizard-modal');
  await expect(modal).toBeVisible();
  await expect(modal).toHaveAttribute('role', 'dialog');
  await expect(modal).toHaveAttribute('aria-modal', 'true');

  const focusable = modal.locator(
    'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );
  const count = await focusable.count();
  expect(count).toBeGreaterThan(0);

  // Focus the last focusable element; Tab should wrap back inside the dialog.
  await focusable.nth(count - 1).focus();
  await page.keyboard.press('Tab');
  const activeInside = await page.evaluate(() => {
    const m = document.querySelector('#onboarding-wizard-modal');
    return !!m && m.contains(document.activeElement);
  });
  expect(activeInside).toBe(true);

  // Shift+Tab from the first element should wrap to the last, still inside.
  await focusable.first().focus();
  await page.keyboard.press('Shift+Tab');
  const stillInside = await page.evaluate(() => {
    const m = document.querySelector('#onboarding-wizard-modal');
    return !!m && m.contains(document.activeElement);
  });
  expect(stillInside).toBe(true);
});
