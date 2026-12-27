import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { built } from './implementFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const measured = (high) => JSON.stringify({ status: 'measured', value_low: high / 2, value_high: high, currency: 'AED',
  text: `AED ${high.toLocaleString('en-US')} a year, measured from the orders table` });
const evidence = (...tables) => JSON.stringify({ tables: Object.fromEntries(tables.map((t) => [t, { columns: [] }])) });
const USE_CASES = [
  { id: 'N01-U01', name_with_technique: 'Predict churn', primary_table: 'main.s.orders', tables_involved: 'main.s.orders', value_estimate: measured(6000), data_evidence: evidence('main.s.orders'), inspire_score: '7.4' },
  { id: 'N01-U02', name_with_technique: 'Forecast weekly orders', primary_table: 'main.s.orders', tables_involved: 'main.s.orders', value_estimate: measured(9000), data_evidence: evidence('main.s.orders'), inspire_score: '8.1' },
];
const STATE = { ...REVIEW_STATE, useCases: USE_CASES, history: [built({ use_case_id: 'N01-U01' })] };

test('pressing Build Now twice in the same tick on one use case sends one preflight and one build', async () => {
  const log = { submits: [], preflights: 0 };
  const mount = (app) => {
    app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
    app.get('/api/showcase', (_req, res) => res.json({}));
    app.post('/api/inspire/implement/preflight', (_req, res) => { log.preflights += 1; res.json({ checks: {} }); });
    app.post('/api/inspire/implement/submit', (req, res) => {
      log.submits.push(req.body);
      res.json({ session_id: '42', use_case_id: req.body.spec.use_case_id, spec_version: 1, summary: {}, warnings: [] });
    });
  };
  const ui = await openUi('app', STATE, '', { mount });
  const { page } = ui;
  try {
    await page.goto(`${page.url().split('#')[0]}#/build/42/N01-U01`).catch(() => {});
    await page.locator('[data-build-next-step]').waitFor({ timeout: 20000 });
    await page.locator('[data-next-step-row="N01-U02"]').getByRole('button', { name: 'Build Now', exact: true })
      .evaluate((el) => { el.click(); el.click(); });
    await until(() => log.submits.length >= 1, 'a build submitted');
    await new Promise((resolve) => setTimeout(resolve, 1500));
    assert.equal(log.preflights, 1);
    assert.equal(log.submits.length, 1);
  } finally {
    await ui.close();
  }
});
