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
const savedText = async (ui) => {
  const box = ui.page.locator('[data-overall] [data-metric="saved"]');
  await box.waitFor({ timeout: 20000 });
  return box.innerText();
};

test('REQ-594k: the all-runs saved against consultant cost shows hours x rate when counted, and no figure when switched off in Settings', async () => {
  const on = await openUi('choose', { sessions }, '', { mount });
  try {
    assert.match(await savedText(on), /\$[\d.,]+\s*[KMB]?[\s\S]*h × \$250\/h/);
    assert.deepEqual(on.pageErrors, []);
  } finally { await on.close(); }
  const init = (page) => page.addInitScript(() => localStorage.setItem('inspire_value_enabled', 'false'));
  const off = await openUi('choose', { sessions }, '', { mount, init });
  try {
    const txt = await savedText(off);
    assert.doesNotMatch(txt, /\$/, `no consultant figure when it is switched off: ${txt}`);
    assert.match(txt, /not counted/);
    assert.deepEqual(off.pageErrors, []);
  } finally { await off.close(); }
});
