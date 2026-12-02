import fs from 'node:fs/promises';
import path from 'node:path';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';

/**
 * Phase 98b — two-user conflict resolution.
 *
 * User A (contributor) stages a changeset against the current note. User B
 * (admin) edits the same note afterwards, so the three-way merge conflicts.
 * The admin resolves the conflict block from the UI and applies it; the final
 * file must contain the chosen side and never lose either edit to corruption.
 */

const noteId = `e2e-conflict-${process.pid}`;
const noteRelative = `wiki/general/${noteId}.md`;
const notePath = path.resolve(process.cwd(), noteRelative);
const changesetDir = path.resolve(process.cwd(), '.wiki-forge', 'changesets');

const baseContent = '# Conflitto E2E\n\nbase line\n';
const oursContent = '# Conflitto E2E\n\nversione admin\n';
const theirsContent = '# Conflitto E2E\n\nversione contributor\n';

async function loginAs(page: Page, username: string, password: string, advanced = false): Promise<void> {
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
  await page.locator('[data-role="login-username"]').fill(username);
  await page.locator('[data-role="login-password"]').fill(password);
  await page.locator('[data-role="login-submit"]').click();
  await expect(page.locator('[data-role="login-overlay"]')).toBeHidden();
}

async function bearer(page: Page): Promise<string> {
  const token = await page.evaluate(() => localStorage.getItem('wiki-forge:auth-token') ?? '');
  expect(token).not.toBe('');
  return token;
}

async function api<T>(
  page: Page,
  endpoint: string,
  body?: unknown,
): Promise<{ status: number; json: T }> {
  const token = await bearer(page);
  const result = await page.evaluate(async ({ endpoint, body, token }) => {
    const response = await fetch(endpoint, {
      method: body === undefined ? 'GET' : 'POST',
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        Authorization: `Bearer ${token}`,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { status: response.status, json: await response.json() };
  }, { endpoint, body, token });
  return result as { status: number; json: T };
}

test.afterAll(async () => {
  await fs.rm(notePath, { force: true });
  const files = await fs.readdir(changesetDir).catch(() => [] as string[]);
  await Promise.all(
    files
      .filter((name) => name.endsWith('.json'))
      .map(async (name) => {
        const absolute = path.join(changesetDir, name);
        const raw = await fs.readFile(absolute, 'utf-8').catch(() => '');
        if (raw.includes(noteRelative)) await fs.rm(absolute, { force: true });
      }),
  );
});

test('due utenti risolvono un conflitto a blocchi senza perdere dati', async ({ browser }) => {
  await fs.mkdir(path.dirname(notePath), { recursive: true });
  await fs.writeFile(notePath, baseContent, 'utf-8');

  const adminContext: BrowserContext = await browser.newContext();
  const contributorContext: BrowserContext = await browser.newContext();
  const admin = await adminContext.newPage();
  const contributor = await contributorContext.newPage();

  try {
    await loginAs(admin, 'e2e-admin', 'E2EPassword!2026', true);

    const suffix = `${process.pid}`;
    const username = `e2e-contributor-${suffix}`;
    const password = 'Contributor!2026';
    const created = await api<{ success: boolean; user?: { username: string } }>(admin, '/api/users', {
      username,
      password,
      roles: ['Contributor'],
      active: true,
    });
    expect(created.status).toBe(200);
    expect(created.json.success).toBe(true);

    await loginAs(contributor, username, password);

    const staged = await api<{ success: boolean; changeset: { id: string } }>(
      contributor,
      '/api/v1/changesets',
      {
        description: 'Contributor propone una modifica',
        rationale: 'E2E conflitto a tre vie',
        sources: [noteRelative],
        edits: [{
          file: noteRelative,
          action: 'modify',
          proposed_content: theirsContent,
        }],
      },
    );
    expect(staged.status).toBe(201);
    expect(staged.json.success).toBe(true);

    // Admin edits the same note after the changeset was staged: the stored
    // original now differs from the live file, which forces a conflict.
    const saved = await api<{ success: boolean }>(admin, '/api/wiki/save', {
      id: noteId,
      folder: 'general',
      title: 'Conflitto E2E',
      content: oursContent,
    });
    expect(saved.status).toBe(200);
    expect(saved.json.success).toBe(true);

    await admin.locator('#header-more-btn').click();
    await admin.locator('#menu-item-global-changesets').click();
    const modal = admin.locator('#changeset-review-modal-root');
    await expect(modal).toBeVisible();

    const blockSelect = modal.locator('select[data-block-choice]').first();
    await expect(blockSelect).toBeVisible();
    await blockSelect.selectOption('theirs');
    await modal.locator('[data-apply-blocks]').first().click();

    const resolution = modal.locator('textarea[data-resolution]').first();
    await expect(resolution).not.toHaveValue(/<<<<<<< ours/);
    await expect(resolution).toHaveValue(/versione contributor/);

    await modal.locator('#cs-approve-btn').click();
    await expect.poll(async () => fs.readFile(notePath, 'utf-8')).toContain('versione contributor');
    const finalContent = await fs.readFile(notePath, 'utf-8');
    expect(finalContent).not.toContain('<<<<<<< ours');
    expect(finalContent).not.toContain('>>>>>>> theirs');
    expect(finalContent).toContain('versione contributor');
  } finally {
    await adminContext.close();
    await contributorContext.close();
  }
});
