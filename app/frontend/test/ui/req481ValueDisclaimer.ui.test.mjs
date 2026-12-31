// REQ-481 (Amr): every page that shows a dollar value after a calculation carries a disclaimer: estimated or calculated, not promised,
// Databricks does not promise the number, and a specialist business value team must validate it. Runs the real Choose page.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const VALUED = { totals: [{ currency: 'USD', amount: 120000, calculated: 120000, estimated: 0 }], n: 1, n_calculated: 1, n_estimated: 0, n_measured: 0, n_none: 0, n_shared: 0 };
const EMPTY = { totals: [], n: 1, n_calculated: 0, n_estimated: 0, n_measured: 0, n_none: 1, n_shared: 0 };

async function disclaimerCount(value) {
  const mount = (app) => {
    app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
    app.get('/api/showcase', (_req, res) => res.json({}));
    app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ runs: [{ session_id: '42', name: 'Acme', ...value, run_value: value }], all: value, truncated: false }));
  };
  const ui = await openUi('app', { ...REVIEW_STATE }, '', { mount });
  try {
    await ui.page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
    await ui.page.locator('[data-run="42"]').waitFor({ timeout: 20000 });
    await ui.page.waitForTimeout(500);
    const nodes = ui.page.locator('[data-value-disclaimer]');
    return { count: await nodes.count(), text: (await nodes.count()) ? (await nodes.first().innerText()).replace(/\s+/g, ' ').trim() : '' };
  } finally { await ui.close(); }
}

test('REQ-481 must-fail: a page with a calculated dollar value shows the disclaimer: estimated, not promised, not guaranteed by Databricks, validated by a business value team', async () => {
  const { count, text } = await disclaimerCount(VALUED);
  assert.equal(count, 1, 'one disclaimer on a page with a value');
  assert.match(text, /estimated or calculated value, not a promised value/i);
  assert.match(text, /Databricks does not promise or guarantee this number/i);
  assert.match(text, /business value teams in your organization must validate every number/i);
});

test('REQ-481 must-keep: a page with no calculated value shows no disclaimer', async () => {
  assert.equal((await disclaimerCount(EMPTY)).count, 0);
});
