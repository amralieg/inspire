// C47-CUJ-B-GAPS-G18 (REQ-AUD-12, REQ-594k): the Runs row reads the run's documents from the portfolio, so its "effort saved" hours equal the Results header's
// (10 use cases x 6 h + 10 documents x 16 h = 220 h, not 60 h). Browser test: runs on Databricks CI only.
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

test('G18: the Runs row counts the run documents in its effort saved hours (must-fail on the base: 60 hours)', async () => {
  const ui = await openUi('runs', {}, '', { mount });
  try {
    const row = ui.page.locator('[data-run-row="p-9"]');
    await row.locator('[data-consultant-saved]').waitFor({ timeout: 15000 });
    await ui.page.waitForFunction(() => /220 hours/.test(document.querySelector('[data-run-row="p-9"]')?.innerText || ''), null, { timeout: 10000 });
    assert.match(await row.innerText(), /220 hours at/);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
