// C47-CUJ-B-GAPS-G16 (REQ-489, REQ-165): the Start run card names its value tile with the one shared run-value label the Results header uses
// (RUN_VALUE_LABEL), and neither wording reads as a cost ("of this run", "cost").
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { inspireScoreFromUc } from '../../src/lib/useCaseFields.js';

test.after(closeBrowser);

const ago = (ms) => new Date(Date.now() - ms).toISOString();
const ucs = (scores, titles) => scores.map((s, i) => ({ Name: titles[i], inspire_score: s }));
const mean = (list) => list.reduce((sum, uc) => sum + inspireScoreFromUc(uc), 0) / list.length;
const RUNS = {
  81: { name: 'Alpha Bakery', ucs: ucs([8.0, 7.0, 6.5, 9.2], ['Forecast bread demand', 'Cut oven energy', 'Route deliveries', 'Spot waste early']) },
  82: { name: 'Beta Foods', ucs: ucs([5.1, 6.3, 4.4], ['Plan shift rosters', 'Price promotions', 'Predict stock-outs']) },
  83: { name: 'Gamma Retail', ucs: ucs([3.0, 4.0, 5.0], ['Score supplier risk', 'Match returns to causes', 'Reduce wasted packaging']) },
};
const sessions = Object.entries(RUNS).map(([sid, run], i) => ({
  session_id: sid, business_name: run.name, completed_percent: 100, processing_status: 'done', create_at: ago(60000 * (i + 1)), completed_on: ago(60000 * (i + 1)),
  business_runs: 1, business_rank: 1,
  usecase_overview: { total: run.ucs.length, high: 1, meets: 2, below: run.ucs.length - 2, domains: 2, unread: {}, avg_inspire_score: mean(run.ucs),
    preview_use_cases: run.ucs.slice(0, 2).map((uc) => ({ Name: uc.Name, name_with_technique: null })), use_case_titles: run.ucs.map((uc) => uc.Name) },
}));
const state = {
  sessions,
  portfolioRuns: [{ runs: '3', businesses: '3' }],
  portfolioUseCases: [
    { sid: null, is_total: '1', use_cases: '10', domains: '3', subdomains: '4', best_of_best: '0' },
    ...Object.entries(RUNS).map(([sid, run]) => ({ sid, is_total: '0', use_cases: String(run.ucs.length), domains: '2', subdomains: '2', best_of_best: '0' })),
  ],
  portfolioMvps: [
    { sid: null, is_total: '1', mvps_started: '3', mvps_live: '2', mvps_building: '1', mvps_failed: '0', apps: '1', dashboards: '1', genie_spaces: '1', alerts: '0' },
    { sid: '81', is_total: '0', mvps_started: '3', mvps_live: '2', mvps_building: '1', mvps_failed: '0', apps: '1', dashboards: '1', genie_spaces: '1', alerts: '0' },
  ],
};
const value = (amount) => ({ totals: [{ currency: 'USD', amount, calculated: 0, estimated: amount }], n: 3, n_calculated: 0, n_estimated: 1, n_measured: 0, n_none: 0, n_shared: 0 });
const TOTALS = { runs: [{ session_id: '81', run_value: value(3.1e6) }, { session_id: '82', run_value: value(1.2e6) }, { session_id: '83', run_value: value(0.4e6) }],
  all: value(4.7e6), truncated: false, cap: 20 };
const mount = (app) => app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(TOTALS));
const CHIPS = ['use_cases', 'quality_bar', 'high_priority', 'domains', 'mvps_built', 'mvps_building', 'mvps_failed'];
const rows = (page) => page.locator('[data-run]').evaluateAll((els) => els.map((el) => el.getAttribute('data-run')));

async function open() {
  const ui = await openUi('choose', state, '', { mount });
  await ui.page.locator('[data-run="83"] [data-metric="value"]').waitFor({ timeout: 20000 });
  return ui;
}

const panelSrc = readFileSync(new URL('../../src/components/ValueTotalsPanel.jsx', import.meta.url), 'utf8');
const headerSrc = readFileSync(new URL('../../src/components/results/RunHeader.jsx', import.meta.url), 'utf8');

test('REQ-489/REQ-165: the Start run card value tile carries the Results header label, one shared constant, never a cost-like word', async () => {
  const shared = /export const RUN_VALUE_LABEL = '([^']+)'/.exec(panelSrc)?.[1];
  assert.ok(shared, 'ValueTotalsPanel exports RUN_VALUE_LABEL');
  assert.match(headerSrc, /RUN_VALUE_LABEL/, 'the Results header uses the shared label');
  assert.doesNotMatch(shared, /of this run|cost/i);
  const ui = await open();
  try {
    for (const sid of ['81', '82', '83']) {
      const box = ui.page.locator(`[data-run="${sid}"] [data-metric="value"]`);
      assert.equal(await box.getAttribute('data-stat'), shared, `run ${sid} value tile label is the Results label`);
      assert.match(await box.innerText(), new RegExp(shared, 'i'));
      assert.doesNotMatch(await box.innerText(), /of this run|total value|\bcost\b/i, `run ${sid} value tile never reads like a cost`);
    }
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
