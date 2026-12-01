import { expect, type Page } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';

export async function login(page: Page, advanced = false): Promise<void> {
  await page.addInitScript(({ advanced }) => {
    localStorage.setItem('wiki-forge:onboarding-completed', 'true');
    if (advanced) {
      localStorage.setItem('wiki-forge:advanced-mode', 'true');
      localStorage.setItem('wiki-forge:pinned-actions', JSON.stringify([
        'global:projects', 'global:research', 'global:study', 'global:docsWiki',
        'global:exportWikiZip', 'global:chat', 'global:help', 'global:tools',
        'global:config', 'global:wizard', 'global:keWorkbench', 'global:changesets',
        'global:template', 'global:customize', 'global:users', 'global:review',
      ]));
    }
  }, { advanced });
  await page.goto('/');
  await expect(page.locator('[data-role="login-overlay"]')).toBeVisible();
  await page.locator('[data-role="login-username"]').fill('e2e-admin');
  await page.locator('[data-role="login-password"]').fill('E2EPassword!2026');
  await page.locator('[data-role="login-submit"]').click();
  await expect(page.locator('[data-role="login-overlay"]')).toBeHidden();
}

export async function expectNoSeriousAxeViolations(page: Page, include?: string): Promise<void> {
  let builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']);
  if (include) builder = builder.include(include);
  const results = await builder.analyze();
  const bad = results.violations.filter(v => v.impact === 'serious' || v.impact === 'critical');
  expect(bad, JSON.stringify(bad.map(v => ({ id: v.id, impact: v.impact, targets: v.nodes.map(n => n.target) })), null, 2)).toEqual([]);
}
