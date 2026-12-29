import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, toView, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';
import { openReader } from './reviewRows.mjs';
import { mountWizard, openCard, PLAN, fakeYearly } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const ago = (ms) => new Date(Date.now() - ms).toISOString();
const value = (calculated, estimated, nc, ne) => ({ totals: [{ currency: 'USD', amount: calculated + estimated, calculated, estimated }], n: nc + ne, n_calculated: nc, n_estimated: ne, n_measured: 0, n_none: 0, n_shared: 0 });
const entry = (status, amount) => ({ status, verb: 'REDUCE COST', amount, currency: 'USD' });
const sessionTotals = { run: { ...value(2e6, 5e5, 1, 1), excluded: [], by_verb: [] }, use_cases: { 'N01-U01': entry('calculated', 2e6), 'N01-U02': entry('estimated', 5e5) } };
const runsTotals = { runs: [{ session_id: '81', run_value: value(2e6, 5e5, 1, 1) }, { session_id: '82', run_value: value(3.5e6, 0, 2, 0) }], all: value(5.5e6, 5e5, 3, 1), truncated: false, cap: 20 };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(req.query.session_id ? sessionTotals : runsTotals));
};
const sessions = ['81', '82'].map((sid, i) => ({ session_id: sid, business_name: `Run ${sid}`, completed_percent: 100, processing_status: 'done', create_at: ago(60000 * (i + 1)), completed_on: ago(60000 * (i + 1)),
  business_runs: 1, business_rank: 1, usecase_overview: { total: 2, high: 1, meets: 1, below: 1, domains: 1, unread: {}, avg_inspire_score: 6, preview_use_cases: [], use_case_titles: ['A', 'B'] } }));

test('REQ-439: the run page shows the run total as the sum of its use case values, with the calculated and estimated counts', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount });
  try {
    await ui.page.locator('[data-run-header-value] [data-run-value-box]').waitFor({ timeout: 20000 });
    await toView(ui.page, 'Overview');
    const panel = ui.page.locator('[data-value-run-panel]');
    await panel.waitFor({ timeout: 20000 });
    assert.match(await panel.locator('[data-total-amount]').first().innerText(), /\$2\.5M/);
    const text = await panel.innerText();
    assert.match(text, /1 reviewed calculation/);
    assert.match(text, /1 (provisional|estimate)/i);
  } finally { await ui.close(); }
});

test('REQ-439: the all-runs page shows the total across runs with the counts', async () => {
  const ui = await openUi('choose', { sessions }, '', { mount });
  try {
    await ui.page.locator('[data-overall] [data-metric="value"]').waitFor({ timeout: 20000 });
    await ui.page.getByRole('button', { name: 'Value across all runs', exact: true }).click();
    const panel = ui.page.locator('[data-value-all-panel]');
    await panel.waitFor({ timeout: 10000 });
    assert.match(await panel.locator('[data-total-amount]').first().innerText(), /\$6M/);
    assert.match(await panel.innerText(), /3 reviewed calculations/);
  } finally { await ui.close(); }
});

test('REQ-439: a use case card opens "How we got this number" with the per-kind sum and the amount', async () => {
  const D0 = PLAN.drivers[0];
  const inputs = Object.fromEntries(D0.asks.map((a) => [a.id, 10]));
  const answers = { drivers: { [D0.id]: { on: true, inputs } } };
  const yearly = fakeYearly({ plan: PLAN, answers }, { calculated: true });
  const { ui, card, page } = await openCard(mountWizard({ saved: { version: 2, answers, yearly } }));
  try {
    const reader = await openReader(page, card);
    await reader.getByRole('button', { name: /How we got this number/ }).click();
    const how = reader.locator('[data-value-how]');
    await how.waitFor();
    assert.ok(await how.locator('[data-how-part]').count() >= 1, 'a part per kind');
    const text = await how.innerText();
    assert.match(text, /×/);
    assert.match(text, /= \$3K/);
    assert.match(text, /3 of 3 groups covered/);
  } finally { await ui.close(); }
});
