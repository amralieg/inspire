import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const CHOSEN = { totals: [{ currency: 'USD', amount: 1e6, calculated: 1e6, estimated: 0 }], n: 1, n_calculated: 1, n_estimated: 0, n_measured: 0, n_none: 0, n_shared: 0,
  currency: 'AED', rates: { USD: 3.6725 }, rates_source: 'today' };
const PLAIN = { totals: [{ currency: 'USD', amount: 2e6, calculated: 2e6, estimated: 0 }], n: 1, n_calculated: 1, n_estimated: 0, n_measured: 0, n_none: 0, n_shared: 0 };
const TOTALS = { runs: [{ session_id: '42', name: 'Acme', ...CHOSEN, run_value: CHOSEN }, { session_id: '50', name: 'Beta', ...PLAIN, run_value: PLAIN }],
  all: CHOSEN, truncated: false, cap: 20 };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(TOTALS));
};
const text = async (loc) => (await loc.innerText()).replace(/\s+/g, ' ').trim();

test('REQ-103: the Runs page shows a one-currency run in the currency the user chose, and an unconverted run as it is', async () => {
  const ui = await openUi('app', REVIEW_STATE, '', { mount });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
    const chosen = page.locator('[data-run="42"] [data-run-value-box]');
    await chosen.waitFor({ timeout: 20000 });
    assert.ok(/AED/.test(await text(chosen)) && !/\$|USD/.test(await text(chosen)), `run 42 box is in AED, got "${await text(chosen)}"`);
    const plain = page.locator('[data-run="50"] [data-run-value-box]');
    assert.ok((await text(plain)).includes('$2M'), `run 50 box stays in USD, got "${await text(plain)}"`);
    await page.getByRole('button', { name: 'Value across all runs', exact: true }).click();
    const total = page.locator('[data-value-all-panel] [data-value-total]').first();
    await total.waitFor({ timeout: 20000 });
    assert.ok(/AED/.test(await text(total)) && /today's rates/.test(await text(total)), `all-runs total is in AED at today's rates, got "${await text(total)}"`);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
