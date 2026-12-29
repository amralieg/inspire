import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { built } from './implementFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const measured = (high) => JSON.stringify({ status: 'measured', value_low: high / 2, value_high: high, currency: 'AED', text: `AED ${high} a year, measured` });
const uc = (id, name, high) => ({ id, use_case: name, name_with_technique: name, primary_table: `main.s.${id}`, tables_involved: `main.s.${id}`,
  value_estimate: measured(high), data_evidence: JSON.stringify({ tables: { [`main.s.${id}`]: { columns: [] } } }), inspire_score: '7' });
const FOUR = [uc('N01-U01', 'Predict churn', 6000), uc('N01-U02', 'Score upsell', 2000), uc('N02-U01', 'Track stock outs', 9000), uc('N03-U01', 'Reorder timing', 1200)];
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
};
const BUILD_NEXT = '[data-next-build-nudge], [data-build-next], [data-build-next-row], [data-build-next-step]';

async function go(page, hash) {
  await page.waitForLoadState('networkidle');
  await page.waitForFunction(() => !document.body.innerText.includes('Connecting to workspace'), null, { timeout: 20000 });
  await page.evaluate((target) => { window.location.hash = target; }, hash);
}

test('REQ-105: with a live MVP the Build page offers the next build, and neither Home nor Start shows any Build next', async () => {
  const ui = await openUi('app', { ...REVIEW_STATE, useCases: FOUR, history: [built({ use_case_id: 'N01-U01' })] }, '', { mount });
  const { page } = ui;
  try {
    await go(page, '#/build/42/N01-U01');
    await page.locator('[data-next-build-nudge]').waitFor({ timeout: 20000 });
    for (const hash of ['#/home', '#/start']) {
      await go(page, hash);
      await page.waitForFunction((h) => window.location.hash === h, hash, { timeout: 10000 });
      await page.waitForFunction(() => !document.querySelector('[data-build-next-step]') && !document.querySelector('[data-next-build-nudge]'), null, { timeout: 10000 });
      await page.waitForTimeout(800);
      assert.equal(await page.locator(BUILD_NEXT).count(), 0, `${hash} shows no Build next`);
    }
  } finally {
    await ui.close();
  }
});
