// REQ-512d: Review has no Build next section; the run box shows the run name and the run total value.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const RUN_VALUE = { totals: [{ currency: 'USD', amount: 3.1e6, calculated: 3.1e6, estimated: 0 }], currency: 'USD', n: 6, n_calculated: 6, n_estimated: 0, n_measured: 0, n_none: 0, n_shared: 0 };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ run: RUN_VALUE, runs: [{ session_id: '42', run_value: RUN_VALUE }], all: RUN_VALUE, truncated: false, cap: 20 }));
};
const RUN_NAME = 'Acme Use Cases Catalog';
const RUN_TOTAL = '$3.1M';

test('the Review page has no Build next and the run box shows the run name and the total value', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount });
  const { page } = ui;
  try {
    const box = page.locator('[data-run-total-value]').first();
    await box.waitFor({ timeout: 15000 });
    const head = page.locator('section:has([data-run-total-value])').first();
    const headText = await head.innerText();
    assert.ok(headText.includes(RUN_NAME), `the run box shows the run name ${RUN_NAME}`);
    assert.equal(await box.locator('[data-run-value-box]').innerText().then((t) => t.includes(RUN_TOTAL)), true, `the run value box shows ${RUN_TOTAL}`);
    const body = await page.locator('body').innerText();
    assert.doesNotMatch(body, /Build next/i);
    assert.equal(await page.getByText(/Build next/i).count(), 0);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
