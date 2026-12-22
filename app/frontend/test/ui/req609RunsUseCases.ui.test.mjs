import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';

test.after(closeBrowser);

const RUN_VALUE = { totals: [{ currency: 'USD', amount: 3.1e6, calculated: 3.1e6, estimated: 0 }], n: 3, n_calculated: 3, n_estimated: 0, currency: 'USD', n_mvps: 0 };
const mount = (app) => {
  app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: [{ plan_id: 'p-9', session_id: '5001', domain: 'Alpha', status: 'done' }] }));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ runs: [{ session_id: '5001', run_value: RUN_VALUE }], all: RUN_VALUE }));
  app.get('/api/inspire/portfolio', (_req, res) => res.json({ totals: { runs: 1, use_cases: 10 }, sessions: { 5001: { use_cases: 10, docs: 0, mvps_live: 0 } }, truncated: false, missing: [] }));
};

test('REQ-609: the Runs row hours count the run use cases (10 x 6 = 60 h), not the use cases that carry a value (3 x 6 = 18 h)', async () => {
  const ui = await openUi('runs', {}, '', { mount });
  try {
    const row = ui.page.locator('[data-run-row="p-9"]');
    await row.locator('[data-consultant-saved]').waitFor({ timeout: 15000 });
    await ui.page.waitForFunction(() => /60 hours/.test(document.querySelector('[data-run-row="p-9"]')?.innerText || ''), null, { timeout: 10000 });
    assert.match(await row.innerText(), /60 hours at/);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
