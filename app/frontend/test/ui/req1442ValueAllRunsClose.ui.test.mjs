// REQ-1442 (walk finding REQ-616): Start > "Value across all runs" opens a panel that closes again: by the toggle, by its X, by Escape and by a click outside.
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

test('REQ-1442: the open Value across all runs panel closes by the toggle, the X, Escape and a click outside, and a click inside keeps it open', async () => {
  const ui = await openUi('choose', { sessions }, '', { mount });
  try {
    await ui.page.locator('[data-overall] [data-metric="value"]').waitFor({ timeout: 20000 });
    const btn = ui.page.getByRole('button', { name: 'Value across all runs', exact: true });
    const panel = ui.page.locator('[data-value-all-panel]');
    const open = async () => { await btn.click(); await panel.waitFor({ timeout: 10000 }); assert.equal(await btn.getAttribute('aria-expanded'), 'true'); };
    const closed = async () => { await panel.waitFor({ state: 'detached', timeout: 10000 }); assert.equal(await btn.getAttribute('aria-expanded'), 'false'); };
    await open(); await btn.click(); await closed();
    await open(); await panel.locator('h2').click(); await panel.waitFor({ timeout: 2000 });
    await panel.getByRole('button', { name: /close/i }).click(); await closed();
    await open(); await ui.page.keyboard.press('Escape'); await closed();
    await open(); await ui.page.mouse.click(5, 5); await closed();
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
