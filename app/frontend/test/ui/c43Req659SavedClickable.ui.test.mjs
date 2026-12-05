import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';

test.after(closeBrowser);

// REQ-659: the discovery cost figure on a run's value box is clickable and opens the hours behind it.
const RUN_VALUE = { totals: [{ currency: 'USD', amount: 3.1e6, calculated: 3.1e6, estimated: 0 }], n: 3, n_calculated: 3, n_estimated: 0, n_mvps: 2, currency: 'USD' };
const mount = (app) => {
  app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: [{ plan_id: 'p-9', session_id: '5001', domain: 'Alpha', status: 'done' }] }));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ runs: [{ session_id: '5001', run_value: RUN_VALUE }], all: RUN_VALUE }));
};

test('REQ-659: the Runs page row discovery cost is a button that opens the consultant hours', async () => {
  const ui = await openUi('runs', {}, '', { mount });
  const { page } = ui;
  try {
    const box = page.locator('[data-run-row="p-9"] [data-consultant-saved]');
    await box.waitFor({ timeout: 20000 });
    const open = box.locator('button[data-consultant-open]');
    assert.equal(await open.count(), 1, 'the figure is a button');
    await open.click();
    assert.equal(await open.getAttribute('aria-expanded'), 'true');
    assert.ok(await box.locator('input').count() > 0, 'the hours open under the figure');
  } finally { await ui.close(); }
});
