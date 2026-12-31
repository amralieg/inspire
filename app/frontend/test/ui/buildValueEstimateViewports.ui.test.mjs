import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { built } from './implementFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const evidence = JSON.stringify({ tables: { 'main.s.orders': { columns: [] } } });
const measured = JSON.stringify({ status: 'measured', value_low: 4500, value_high: 9000, currency: 'AED', text: 'AED 9,000 a year, measured from the orders table' });
const USE_CASES = [
  { id: 'N01-U02', name_with_technique: 'Forecast weekly orders', primary_table: 'main.s.orders', tables_involved: 'main.s.orders', value_estimate: measured, data_evidence: evidence },
  { id: 'N01-U01', name_with_technique: 'Predict churn', primary_table: 'main.s.orders', tables_involved: 'main.s.orders', value_estimate: JSON.stringify({ status: 'measured', value_low: 3000, value_high: 6000, currency: 'AED', text: 'AED 6,000 a year, measured from the orders table' }), data_evidence: evidence },
  { id: 'N01-U03', name_with_technique: 'Flag late shipments', primary_table: 'main.s.orders', tables_involved: 'main.s.orders', value_estimate: JSON.stringify({ status: 'not measured yet', text: 'Value not measured yet' }), data_evidence: evidence },
];
const STATE = { ...REVIEW_STATE, useCases: USE_CASES, history: [built({ use_case_id: 'N01-U01' })] };
const ESTIMATES = { runs: {}, totals: { estimated: {} }, use_cases: { 'N01-U01': null, 'N01-U02': { status: 'set_rule' }, 'N01-U03': { status: 'set_rule' } }, truncated: false, cap: 20 };

for (const [width, height] of [[1440, 900], [1280, 800]]) {
  test(`REQ-1178: at ${width}x${height} the Build page shows the measured figure and the set-a-rule line inside the window, with no sideways scroll`, async () => {
    const mount = (app) => {
      app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
      app.get('/api/showcase', (_req, res) => res.json({}));
      app.get('/api/inspire/value/estimates', (_req, res) => res.json(ESTIMATES));
    };
    const ui = await openUi('app', STATE, '', { mount });
    const { page } = ui;
    try {
      await page.setViewportSize({ width, height });
      await page.goto(`${page.url().split('#')[0]}#/build/42/N01-U01`).catch(() => {});
      await page.getByRole('heading', { name: 'Build', exact: true }).waitFor({ timeout: 20000 });
      const rule = page.locator('[data-value-estimate="set-rule"]').first();
      await rule.waitFor({ timeout: 20000 });
      const box = await rule.boundingBox();
      assert.ok(box && box.width > 0 && box.height > 0, 'the set-a-rule line has a size');
      assert.ok(box.x >= 0 && box.x + box.width <= width, `the line sits inside ${width}px: x ${box.x} w ${box.width}`);
      assert.match(await page.locator('body').innerText(), /AED 9,000 a year/, 'the measured figure shows');
      const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      assert.ok(over <= 0, `no sideways scroll, overflow ${over}px`);
      assert.deepEqual(ui.pageErrors, []);
    } finally {
      await ui.close();
    }
  });
}
