import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
};

async function openStart(state) {
  const ui = await openUi('app', state, '', { mount });
  try {
    await ui.page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
    await ui.page.locator('[data-run="42"]').waitFor({ timeout: 20000 });
  } catch (err) {
    await ui.close();
    throw err;
  }
  return ui;
}

const totals = (page) => page.getByRole('region', { name: 'Across all runs' });
const card = (page, key) => totals(page).locator(`[data-portfolio-card="${key}"]`);
const value = async (page, key) => (await card(page, key).locator('[data-card-value]').innerText()).trim();

test('REQ-027 Start shows one overall total across all runs above the run list, counting the latest run of each business', async () => {
  const ui = await openStart(REVIEW_STATE);
  const { page } = ui;
  try {
    await totals(page).waitFor({ timeout: 20000 });
    await card(page, 'businesses').locator('[data-card-value]').filter({ hasText: /^\d/ }).waitFor({ timeout: 20000 });
    assert.equal(await value(page, 'businesses'), '3');
    assert.equal(await value(page, 'runs'), '6');
    assert.equal(await value(page, 'use_cases'), '18', 'the total is summed across every run, not one run');
    const above = await page.evaluate(() => Boolean(document.querySelector('[data-portfolio]').compareDocumentPosition(document.querySelector('[data-run="42"]')) & Node.DOCUMENT_POSITION_FOLLOWING));
    assert.equal(above, true, 'the overall total sits above the runs list');
    await card(page, 'businesses').click();
    assert.equal(await page.locator('[data-run-filter] p').innerText(), 'Showing: the latest run of each of 3 businesses');
    assert.deepEqual(await page.locator('[data-run]').evaluateAll((els) => els.map((el) => el.getAttribute('data-run'))), ['42', '50', '51'], 'one latest run per business');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
