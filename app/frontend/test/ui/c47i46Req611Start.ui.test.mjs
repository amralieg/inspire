// REQ-611 A (rename everywhere, "do not call it consultant cost save, called it Discovery Effort Saved"); REQ-780 removed the Expected ROI box.
// The Start (choose) run cards carried the old "Discovery cost saved" label. Browser test: runs on Databricks CI only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';

test.after(closeBrowser);

const RUN_VALUE = { totals: [{ currency: 'USD', amount: 3.1e6, calculated: 3.1e6, estimated: 0 }], n: 10, n_calculated: 10, n_estimated: 0, currency: 'USD', n_mvps: 0 };
const mount = (app) => {
  app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: [{ plan_id: 'p-9', session_id: '5001', domain: 'Alpha', status: 'done' }] }));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ runs: [{ session_id: '5001', run_value: RUN_VALUE }], all: RUN_VALUE }));
  app.get('/api/inspire/portfolio', (_req, res) => res.json({ totals: { runs: 1, use_cases: 10 }, sessions: { 5001: { use_cases: 10, docs: 10 } }, truncated: false, missing: [] }));
};

test('REQ-611: the Start run card box reads "Discovery effort saved", never "cost saved" or "Expected ROI"', async () => {
  const ui = await openUi('choose', {}, '', { mount });
  try {
    const box = ui.page.locator('[data-run-boxes] [data-metric="saved"]').first();
    await box.waitFor({ timeout: 20000 });
    const text = await box.innerText();
    assert.match(text, /discovery effort saved/i);
    assert.doesNotMatch(await ui.page.locator('body').innerText(), /cost saved|expected roi/i);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
