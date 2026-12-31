// REQ-487 (Amr: "the runs page should not have this list, i just need the number"): the all-runs panel shows the number box and no per-run table.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const value = (calculated, estimated) => ({ totals: [{ currency: 'USD', amount: calculated + estimated, calculated, estimated }], n: 3,
  n_calculated: calculated ? 1 : 0, n_estimated: estimated ? 1 : 0, n_measured: 0, n_none: 0, n_shared: 0 });
const runs = [['42', 'Acme', 3.1e6, 0], ['50', 'Beta Foods', 0, 25e6], ['51', 'Gamma', 1e6, 0]]
  .map(([session_id, name, c, e]) => ({ session_id, name, ...value(c, e), run_value: value(c, e) }));
const TOTALS = { runs, all: value(4.1e6, 25e6), truncated: false, cap: 20 };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(TOTALS));
};

test('REQ-487: Value across all runs shows the one number and no per-run list, even with several runs', async () => {
  const ui = await openUi('app', REVIEW_STATE, '', { mount });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
    await page.getByRole('button', { name: 'Value across all runs', exact: true }).click();
    const panel = page.locator('[data-value-all-panel]');
    await panel.locator('[data-total-amount]').first().waitFor({ timeout: 20000 });
    assert.equal(await panel.locator('table, tr, [data-all-runs-row]').count(), 0, 'no per-run table in the all-runs panel');
    const text = (await panel.innerText()).replace(/\s+/g, ' ');
    for (const name of ['Acme', 'Beta Foods', 'Gamma']) assert.ok(!text.includes(name), `the panel does not list run ${name}`);
    assert.match(text, /\$29(\.1)?M/, 'the all-runs number is shown');
  } finally {
    await ui.close?.();
  }
});
