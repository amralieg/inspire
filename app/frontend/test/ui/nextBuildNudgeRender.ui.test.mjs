import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { built } from './implementFixtures.js';

// REQ-553 (w5n2): render test. After a build is live on the open run, the HEADER shows the dismissible next-build nudge.
test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const measured = (high) => JSON.stringify({ status: 'measured', value_low: high / 2, value_high: high, currency: 'AED', text: `AED ${high} a year, measured` });
const uc = (id, name, high) => ({ id, use_case: name, name_with_technique: name, primary_table: `main.s.${id}`, tables_involved: `main.s.${id}`,
  value_estimate: measured(high), data_evidence: JSON.stringify({ tables: { [`main.s.${id}`]: { columns: [] } } }), inspire_score: '7' });
const FOUR = [uc('N01-U01', 'Predict churn', 6000), uc('N01-U02', 'Score upsell', 2000), uc('N02-U01', 'Track stock outs', 9000), uc('N03-U01', 'Reorder timing', 1200)];
const mountBase = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
};
async function go(page, hash) {
  await page.waitForLoadState('networkidle');
  await page.waitForFunction(() => !document.body.innerText.includes('Connecting to workspace'), null, { timeout: 20000 });
  await page.evaluate((target) => { window.location.hash = target; }, hash);
}

test('REQ-553: with a live build the header renders the next-build nudge, Open goes to it, Dismiss hides it', async () => {
  const ui = await openUi('app', { ...REVIEW_STATE, useCases: FOUR, history: [built({ use_case_id: 'N01-U01' })] }, '', { mount: mountBase });
  const { page } = ui;
  try {
    await go(page, '#/build/42/N01-U01');
    const nudge = page.locator('header [data-next-build-nudge], [data-next-build-nudge]').first();
    await nudge.waitFor({ timeout: 20000 });
    assert.match(await nudge.innerText(), /Next best use case to build: \S+/);
    await page.locator('[data-next-build-open="N02-U01"]').click();
    await page.waitForFunction(() => window.location.hash.includes('N02-U01'), null, { timeout: 10000 });
    await page.locator('[data-next-build-dismiss]').click();
    await page.waitForFunction(() => !document.querySelector('[data-next-build-nudge]'), null, { timeout: 10000 });
  } finally {
    await ui.close();
  }
});

test('REQ-553: with nothing built the header renders no next-build nudge', async () => {
  const ui = await openUi('app', { ...REVIEW_STATE, useCases: FOUR, history: [] }, '', { mount: mountBase });
  const { page } = ui;
  try {
    await go(page, '#/build/42/N01-U01');
    await page.locator('[aria-label="Use case"]').waitFor({ timeout: 20000 });
    await page.waitForTimeout(800);
    assert.equal(await page.locator('[data-next-build-nudge]').count(), 0);
  } finally {
    await ui.close();
  }
});
