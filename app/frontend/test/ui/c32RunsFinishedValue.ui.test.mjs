// c32_val1 RC7W-W4-10 (T-VAL-10, REQ-505): a finished run on the Runs page says Finished (not "No progress yet") and shows its business value box
// and the disclaimer. Browser test: runs on Databricks CI only, not on the Mac.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';

test.after(closeBrowser);

const RUN_VALUE = { totals: [{ currency: 'USD', amount: 3.1e6, calculated: 3.1e6, estimated: 0 }], n: 3, n_calculated: 3, n_estimated: 0, currency: 'USD' };
const mount = (app) => {
  app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: [{ plan_id: 'p-9', session_id: '5001', domain: 'Alpha', status: 'done' }] }));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ runs: [{ session_id: '5001', run_value: RUN_VALUE }], all: RUN_VALUE }));
};

test('RC7W-W4-10: a done run says Finished and shows its value box and the disclaimer (must-fail on the base)', async () => {
  const ui = await openUi('runs', {}, '', { mount });
  const { page } = ui;
  try {
    const row = page.locator('[data-run-row="p-9"]');
    await row.waitFor({ timeout: 15000 });
    assert.doesNotMatch(await row.innerText(), /No progress yet/);
    await row.locator('[data-run-value-box]').waitFor({ timeout: 10000 });
    assert.match(await row.innerText(), /\$3\.1M/);
    assert.ok(await page.getByText(/estimate/i).count(), 'disclaimer shown');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

// c42b T-VAL-10: every run row shows its amount, or "Not calculated" when no value is stored (queued, running or old runs).
test('c42b T-VAL-10: each run row shows its amount or Not calculated (must-fail on the base)', async () => {
  const mountTwo = (app) => {
    app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: [
      { plan_id: 'p-9', session_id: '5001', domain: 'Alpha', status: 'done' },
      { plan_id: 'p-8', session_id: '5002', domain: 'Beta', status: 'queued' },
    ] }));
    app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ runs: [{ session_id: '5001', run_value: RUN_VALUE }], all: RUN_VALUE }));
  };
  const ui = await openUi('runs', {}, '', { mount: mountTwo });
  try {
    const valued = ui.page.locator('[data-run-row="p-9"]');
    await valued.waitFor({ timeout: 15000 });
    await valued.locator('[data-run-value-box]').waitFor({ timeout: 10000 });
    assert.match(await valued.innerText(), /\$3\.1M/);
    const empty = ui.page.locator('[data-run-row="p-8"]');
    await empty.locator('[data-run-value-state="not-calculated"]').waitFor({ timeout: 10000 });
    assert.match(await empty.innerText(), /Not calculated/);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
