import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
};
const attr = (page) => page.evaluate(() => ({ theme: document.documentElement.getAttribute('data-theme'), scheme: document.documentElement.style.colorScheme }));

test('REQ-1536 the toggle sets the html data-theme attribute and colour scheme, and a reload keeps it', async () => {
  const ui = await openUi('app', { ...REVIEW_STATE, knownRuns: ['42'] }, '#/start', { mount, init: (page) => page.emulateMedia({ colorScheme: 'light' }) });
  try {
    const { page } = ui;
    await page.getByRole('heading', { name: 'Welcome back' }).waitFor({ timeout: 20000 }); await idle(page);
    assert.deepEqual(await attr(page), { theme: 'light', scheme: 'light' });
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    assert.deepEqual(await attr(page), { theme: 'dark', scheme: 'dark' });
    await page.reload();
    await page.getByRole('heading', { name: 'Welcome back' }).waitFor({ timeout: 20000 }); await idle(page);
    assert.deepEqual(await attr(page), { theme: 'dark', scheme: 'dark' });
  } finally { await ui.close(); }
});
