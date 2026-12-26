// REQ-806, D-C165-3: opening a light row makes only that row full; the light rows above it stay light chunks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);
const N = 600;
const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const base = REVIEW_RESULTS.domains[0].use_cases[0];
const many = Array.from({ length: N }, (_, i) => ({ ...base, No: `N${String(Math.floor(i / 20) + 1).padStart(2, '0')}-U${String(i % 20 + 1).padStart(2, '0')}`, 'Use Case Name': `Scale case ${i + 1}`, Name: `Scale case ${i + 1}` }));
const domains = Array.from({ length: N / 20 }, (_, d) => ({ ...REVIEW_RESULTS.domains[0], name: `Domain ${d + 1}`, use_cases: many.slice(d * 20, d * 20 + 20) }));
const ucv = Object.fromEntries(many.map((u, i) => [u.No, { status: 'calculated', amount: 100000 + i * 1000, currency: 'USD', verb: 'CUT COST' }]));
const TOTALS = { run: { totals: [{ currency: 'USD', amount: 1e8, calculated: 1e8, estimated: 0 }], n: N, n_calculated: N, n_estimated: 0, n_measured: 0, n_none: 0, n_shared: 0, by_verb: [{ verb: 'CUT COST', currency: 'USD', amount: 1e8, n: N }] }, use_cases: ucv };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(TOTALS));
};
test('REQ-806: opening light row 300 leaves rows 61 to 299 light', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: { ...REVIEW_RESULTS, domains } }, '', { mount });
  try {
    const list = ui.page.getByRole('region', { name: 'Use case list' });
    await list.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 });
    await ui.page.getByRole('button', { name: `Show all ${N}` }).click();
    const row = (n) => list.locator(`[data-use-case-no="N${String(Math.floor((n - 1) / 20) + 1).padStart(2, '0')}-U${String((n - 1) % 20 + 1).padStart(2, '0')}"]`);
    const lightBefore = await list.locator('[data-row-light]').count();
    assert.equal(await row(300).getAttribute('data-row-light'), '', 'row 300 starts light');
    await row(300).click();
    await list.locator('[data-use-case-row][data-open]').first().waitFor({ timeout: 30000 });
    assert.equal(await row(300).getAttribute('data-row-light'), null, 'the opened row is full');
    assert.equal(await row(299).getAttribute('data-row-light'), '', 'the row above it stays light');
    assert.equal(await list.locator('[data-row-light]').count(), lightBefore - 1, 'only the opened row left the light rows');
  } finally { await ui.close(); }
});
