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

const OPTIONAL = { statements: ['GRANT CREATE ON DATABASE databricks_postgres TO "builder@example.com";'], instructions: [],
  principal: 'builder@example.com', why: 'Optional: pages load faster once your admin runs this. Until then the App reads Delta tables.', optional: true };
const REQUIRED = { statements: ['GRANT SELECT ON TABLE `main`.`s`.`orders` TO `app-sp-2`;'], instructions: [], principal: 'app-sp-2',
  why: 'Inspire reads this with your own access.' };

const historyWith = (permissions) => {
  const row = built({ status: 'ready_with_warnings', use_case_id: 'N01-U01' });
  const assets = JSON.parse(row.asset_status);
  assets.permissions = permissions;
  return { ...row, asset_status: JSON.stringify(assets) };
};

const mountFor = (log) => (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.post('/api/inspire/implement/preflight', (_req, res) => res.json({ checks: {} }));
  app.post('/api/inspire/implement/submit', (req, res) => {
    log.submits.push(req.body);
    res.json({ session_id: '42', use_case_id: req.body.spec.use_case_id, spec_version: 2, summary: {}, warnings: [] });
  });
};

const stateWith = (permissions) => ({ ...REVIEW_STATE, useCases: USE_CASES, history: [historyWith(permissions)] });

const optionalOnly = async (page) => {
  await page.getByRole('heading', { name: 'Build', exact: true }).waitFor({ timeout: 20000 });
  await page.locator('[data-permission-note]').waitFor({ timeout: 15000 });
};

test('REQ-239: opening Build with an optional Lakebase grant shows no Permission Required dialog, and the note says Optional', async () => {
  const ui = await openUi('implement', stateWith([OPTIONAL]), '', { mount: mountFor({ submits: [] }) });
  const { page } = ui;
  try {
    await optionalOnly(page);
    assert.equal(await page.locator('[data-permission-dialog=""]').count(), 0, 'no dialog opens on a Build page open');
    assert.match(await page.locator('[data-permission-note]').innerText(), /Optional/, 'the note says Optional');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('REQ-239: the optional grant dialog opens once from See the grant, stays closed after Close, and a later Build page open shows none', async () => {
  const state = stateWith([OPTIONAL]);
  const first = await openUi('implement', state, '', { mount: mountFor({ submits: [] }) });
  try {
    await optionalOnly(first.page);
    await first.page.locator('[data-permission-note]').getByRole('button', { name: 'See the grant', exact: true }).click({ timeout: 15000 });
    await first.page.locator('[data-permission-dialog=""]').first().waitFor({ timeout: 15000 });
    assert.equal(await first.page.locator('[data-permission-dialog=""]').count(), 1, 'exactly one dialog opens');
    await first.page.locator('[data-permission-dialog=""]').last().getByRole('button', { name: 'Close', exact: true }).click();
    await until(async () => (await first.page.locator('[data-permission-dialog=""]').count()) === 0, 'the dialog closes and stays closed');
  } finally { await first.close(); }
  const second = await openUi('implement', state, '', { mount: mountFor({ submits: [] }) });
  try {
    await optionalOnly(second.page);
    assert.equal(await second.page.locator('[data-permission-dialog=""]').count(), 0, 'a later Build page open shows no dialog');
  } finally { await second.close(); }
});
