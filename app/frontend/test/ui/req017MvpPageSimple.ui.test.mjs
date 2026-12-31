// REQ-017: the MVP (Build) page was too congested: one title, one short line under it, and no paragraph longer than two lines.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { built } from './implementFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
};
const MAX_WORDS = 32;
const STATE = { ...REVIEW_STATE, history: [built({ use_case_id: 'N01-U01' })] };

test('the Build page header is one title and one short line, and no paragraph on it runs past two lines (REQ-017)', async () => {
  const ui = await openUi('app', STATE, '', { mount });
  const { page } = ui;
  try {
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(() => !document.body.innerText.includes('Connecting to workspace'), null, { timeout: 20000 });
    await page.evaluate(() => { window.location.hash = '#/build/42'; });
    await page.getByRole('heading', { level: 1, name: 'Build' }).waitFor({ timeout: 20000 });
    const header = page.locator('[data-page-header]');
    assert.equal(await header.count(), 1, 'one page header');
    assert.equal(await header.locator('h1').count(), 1, 'one title');
    const lines = await header.locator('p').allTextContents();
    assert.equal(lines.length, 1, 'one line under the title, no extra meta');
    assert.ok(lines[0].trim().split(/\s+/).length <= 8, lines[0]);
    const long = await page.locator('main p, [role="main"] p').evaluateAll((els, max) => els
      .map((el) => (el.innerText || '').trim()).filter((t) => t.split(/\s+/).length > max), MAX_WORDS);
    assert.deepEqual(long, [], 'no paragraph over two lines');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
