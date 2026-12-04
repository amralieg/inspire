// d00_4 (RC7W-W8-02, RC7W-W8-05): Start "Value across all runs" shows the all-runs number once, and money is not red.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';

test.after(closeBrowser);

const ago = (ms) => new Date(Date.now() - ms).toISOString();
const sessions = [['81', 'Alpha Bakery'], ['82', 'Beta Foods']].map(([sid, name], i) => ({
  session_id: sid, business_name: name, completed_percent: 100, processing_status: 'done', create_at: ago(60000 * (i + 1)), completed_on: ago(60000 * (i + 1)),
  business_runs: 1, business_rank: 1, usecase_overview: { total: 2, high: 1, meets: 1, below: 1, domains: 1, unread: {}, avg_inspire_score: 7, use_case_titles: ['A', 'B'] },
}));
const value = (amount) => ({ totals: [{ currency: 'USD', amount, calculated: 0, estimated: amount }], n: 3, n_calculated: 0, n_estimated: 1, n_measured: 0, n_none: 0, n_shared: 0 });
const TOTALS = { runs: [{ session_id: '81', run_value: value(3.1e6) }, { session_id: '82', run_value: value(1.2e6) }], all: value(18.9e6), truncated: false, cap: 20 };
const mount = (app) => app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(TOTALS));

async function openAllRuns() {
  const ui = await openUi('choose', { sessions }, '', { mount });
  await ui.page.locator('[data-overall] [data-metric="value"]').waitFor({ timeout: 20000 });
  await ui.page.getByRole('button', { name: 'Value across all runs', exact: true }).click();
  await ui.page.locator('[data-value-all-panel]').waitFor({ timeout: 10000 });
  return ui;
}

test('all runs value shows once', async () => {
  const ui = await openAllRuns();
  try {
    const amounts = await ui.page.locator('[data-total-amount]').allTextContents();
    assert.equal(amounts.length, 1, 'one all-runs number');
    assert.match(amounts[0], /18\.9M|19M/);
  } finally { await ui.close(); }
});

test('money is not red', async () => {
  const ui = await openAllRuns();
  try {
    const red = await ui.page.locator('[data-total-amount].text-db-red-fg, [data-run-value-total].text-db-red-fg').count();
    assert.equal(red, 0, 'no money figure uses text-db-red-fg');
  } finally { await ui.close(); }
});
