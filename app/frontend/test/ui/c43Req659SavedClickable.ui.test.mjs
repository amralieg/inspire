import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

// REQ-659: the discovery cost figure on a run's value box is clickable and opens the hours behind it.
const RUN_VALUE = { totals: [{ currency: 'AED', amount: 12000, calculated: 9000, estimated: 3000 }], n: 2, n_calculated: 1, n_estimated: 1, n_measured: 0, n_none: 0, n_shared: 0, saved: [], kinds: [], n_mvps: 2 };
const TOTALS_ONE = { run: { ...RUN_VALUE, excluded: [], by_verb: [] }, use_cases: {}, run_value: RUN_VALUE };
const TOTALS_ALL = { runs: [{ session_id: '42', name: 'Acme', ...RUN_VALUE, run_value: RUN_VALUE }], all: RUN_VALUE, truncated: false, cap: 20 };
const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(req.query.session_id ? TOTALS_ONE : TOTALS_ALL));
};

test('REQ-659: the Start run card discovery cost is a button that opens the consultant hours', async () => {
  const ui = await openUi('app', { ...REVIEW_STATE }, '', { mount });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
    const box = page.locator('[data-run="42"] [data-consultant-saved]');
    await box.waitFor({ timeout: 20000 });
    const open = box.locator('button[data-consultant-open]');
    assert.equal(await open.count(), 1, 'the figure is a button');
    await open.click();
    assert.equal(await open.getAttribute('aria-expanded'), 'true');
    assert.ok(await box.locator('input').count() > 0, 'the hours open under the figure');
  } finally { await ui.close(); }
});
