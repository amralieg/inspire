// REQ-438, REQ-439: the card shows the score box and the value box side by side, "How we got this number" explains the amount,
// the Results page shows the value of the run, and the runs list shows the value across all runs. HTTP-level mocks of
// GET /api/inspire/value/answers (C5), PUT answers (C3/C4) and GET /api/inspire/value/totals (C6).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, toView, totalsQueryMissing } from './uiSupport.mjs';
import { goTo, saveFrom } from './valueWizardSupport.mjs';
import { openReader } from './reviewRows.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };

const PARTS = [
  { id: 'data', label: 'Fraud losses avoided', verb: 'REDUCE COST', amount: 2000000, per_group: true, inputs: [
    { id: 'records', label: 'fraud cases a year', kind: 'count', value: 2400, source: 'data' },
    { id: 'loss', label: 'loss per case', kind: 'money', value: 4450, source: 'data' },
    { id: 'avoided', label: 'share avoided', kind: 'pct', value: 30, source: 'estimate' }] },
  { id: 'time_saved', label: 'Analyst time saved', verb: 'REDUCE COST', amount: 390000, per_group: false, inputs: [
    { id: 'hours', label: 'hours saved', kind: 'hours', value: 2.5, source: 'estimate' }] },
];
const yearlyOf = ({ amount = 2390000, verb = 'REDUCE COST', calculated = true, stale = false } = {}) => ({ verb, period: 'Per Year', estimated: !calculated,
  calculated, currency: 'USD', total: { unit: 'USD', amount }, parts: PARTS, groups: { grouping_label: 'By region', covered: 7, of: 9 },
  case_noun: 'fraud case', attribution_pct: 40, saved_by: 'sara@example.com', saved_at: '2026-11-20T10:42:00Z', version: 3, stale });
const answerEntry = (yearly) => ({ version: 3, answers: { shape: 2, currency: 'USD', attribution_pct: 40, drivers: {}, calculated: yearly.calculated }, yearly,
  saved_at: '2026-11-20T10:42:00Z', saved_by: 'sara@example.com', stale: Boolean(yearly.stale) });

const useCaseEntry = (status, verb, amount) => (status === 'none' || status === 'no_data'
  ? { status, verb: null, amount: null, currency: null } : { status, verb, amount, currency: 'USD' });
// The C6 reply from the contract example: 3.2M calculated, 2.4M and 1.1M estimated, one with no number.
const RUN_TOTALS = {
  run: { totals: [{ currency: 'USD', amount: 6700000, calculated: 3200000, estimated: 3500000 }], n: 4, n_calculated: 1, n_estimated: 2, n_none: 1,
    by_verb: [{ currency: 'USD', verb: 'AVOID RISK', amount: 3200000 }, { currency: 'USD', verb: 'GROW REVENUE', amount: 2400000 }, { currency: 'USD', verb: 'REDUCE COST', amount: 1100000 }] },
  use_cases: { 'N01-U01': useCaseEntry('calculated', 'AVOID RISK', 3200000), 'N01-U02': useCaseEntry('estimated', 'GROW REVENUE', 2400000),
    'N01-U03': useCaseEntry('estimated', 'REDUCE COST', 1100000), 'N01-U04': useCaseEntry('none') },
};

// state: { answers: {<id>: entry}, totals: C6 reply or null, puts: [], onPut }
function mountWith(state) {
  return (app) => {
    app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
    app.get('/api/showcase', (_req, res) => res.json({}));
    app.get('/api/inspire/value', (_req, res) => res.json({ use_cases: {}, run: { at_stake: [], saved: [], mvps_measured: 0 } }));
    app.get('/api/inspire/value/estimates', (_req, res) => res.json({ use_cases: {}, totals: null }));
    app.get('/api/inspire/value/yearly', (_req, res) => res.json({ use_cases: {} }));
    app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || (state.totals ? res.json(state.totals) : res.status(404).json({ error: 'none' })));
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: state.answers || {} }));
    app.get('/api/inspire/value/answers/history', (_req, res) => res.json({ history: [] }));
    app.put('/api/inspire/value/answers', (req, res) => {
      state.puts?.push(req.body);
      const next = state.onPut ? state.onPut(req.body) : yearlyOf({ amount: 2390000 });
      res.json({ version: 4, yearly: next, disclaimer: 'x' });
    });
  };
}

const withTotals = (id, entry) => ({ ...RUN_TOTALS, use_cases: { ...RUN_TOTALS.use_cases, [id]: entry } });

async function openCard(state) {
  const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount: mountWith(state) });
  const list = ui.page.getByRole('region', { name: 'Use case list' });
  await list.locator('[data-use-case-row]').first().waitFor();
  const card = list.locator('[data-use-case-row]').filter({ hasText: 'Predict churn' });
  return { ui, card, page: ui.page, list };
}
const text = async (loc) => (await loc.innerText()).replace(/\s+/g, ' ').trim();


test('DIAG calculate desktop', async () => {
  const { ui, card, page } = await openCard({ answers: {}, totals: withTotals('N01-U01', useCaseEntry('none')) });
  try {
    await card.locator('[data-value-box]').waitFor({ timeout: 15000 });
    await page.setViewportSize({ width: 1440, height: 1000 });
    for (let k = 0; k < 4; k += 1) {
      const out = await card.evaluate((row) => {
        const chain = (n) => { const o = []; while (n && n !== row.parentElement) { const r = n.getBoundingClientRect(); o.push(`${n.tagName}.${(n.className || '').toString().slice(0, 60)} top=${r.top} h=${r.height}`); n = n.parentElement; } return o; };
        return { score: chain(row.querySelector('[data-score-box]')), value: chain(row.querySelector('[data-value-box]')), rowTop: row.getBoundingClientRect().top, reason: !!row.querySelector('[data-value-reason]') };
      });
      console.log('DIAG', k, JSON.stringify(out));
      await page.waitForTimeout(700);
    }
  } finally { await ui.close(); }
});
