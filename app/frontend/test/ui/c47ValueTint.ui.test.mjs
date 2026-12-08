// REQ-488 REQ-576 (C47-CUJ-B-GAPS-G15): every run card and run header shows a red-themed box with the run's total. The unlayered `.glass` fill
// used to override the tint utility, leaving a red border on a white glass fill; the box keeps its red tint in light and dark.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, setDark, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const ago = (ms) => new Date(Date.now() - ms).toISOString();
const value = (amount) => ({ totals: [{ currency: 'USD', amount, calculated: 0, estimated: amount }], n: 3, n_calculated: 0, n_estimated: 1, n_measured: 0, n_none: 0, n_shared: 0 });
const RUN = { ...value(2500000), excluded: [], by_verb: [] };
const sessionTotals = { run: RUN, use_cases: {}, run_value: value(2500000) };
const runsTotals = { runs: [{ session_id: '81', run_value: value(3e6) }], all: value(3e6), truncated: false, cap: 20 };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(req.query.session_id ? sessionTotals : runsTotals));
};
const sessions = [{ session_id: '81', business_name: 'Run 81', completed_percent: 100, processing_status: 'done', create_at: ago(60000), completed_on: ago(60000),
  business_runs: 1, business_rank: 1, usecase_overview: { total: 3, high: 1, meets: 2, below: 1, domains: 2, unread: {}, avg_inspire_score: 6, preview_use_cases: [], use_case_titles: ['A', 'B', 'C'] } }];
const CHOOSE = { sessions, portfolioRuns: [{ runs: '1', businesses: '1' }], portfolioUseCases: [], portfolioMvps: [] };

// Alpha-composite the box's own fill over its first opaque ancestor; the red channel must lead green and blue (a red tint, not white glass).
const probe = (page, sel) => page.evaluate((s) => {
  const parse = (c) => { const n = (c.match(/-?[\d.]+(?:e-?\d+)?/g) || []).map(Number); return /^color\(/.test(c) ? { rgb: n.slice(0, 3).map((v) => v * 255), a: n[3] ?? 1 } : { rgb: n.slice(0, 3), a: n[3] ?? 1 }; };
  const box = document.querySelector(s);
  const own = parse(getComputedStyle(box).backgroundColor);
  let under = [255, 255, 255];
  for (let e = box.parentElement; e; e = e.parentElement) { const p = parse(getComputedStyle(e).backgroundColor); if (p.a > 0.9) { under = p.rgb; break; } }
  const mix = own.rgb.map((v, i) => v * own.a + under[i] * (1 - own.a));
  return { own: own.rgb, a: own.a, mix };
}, sel);

const assertRed = (p, at) => assert.ok(p.a > 0 && p.a < 0.9 && p.mix[0] > p.mix[1] + 8 && p.mix[0] > p.mix[2] + 8, `${at}: fill ${p.own} alpha ${p.a} composites to ${p.mix.map(Math.round)}, expected a red tint, not plain glass`);

test('REQ-488: the Start run card value tile keeps its red tint in light and dark', async () => {
  const ui = await openUi('choose', CHOOSE, '', { mount });
  try {
    const sel = '[data-run="81"] [data-run-value-box]';
    await ui.page.locator(sel).waitFor({ timeout: 20000 });
    for (const dark of [false, true]) { await setDark(ui.page, dark); assertRed(await probe(ui.page, sel), `choose dark=${dark}`); }
  } finally { await ui.close(); }
});

test('REQ-488: the Results run header value box keeps its red tint in light and dark', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount });
  try {
    const sel = '[data-run-header-value] [data-run-value-box]';
    await ui.page.locator(sel).waitFor({ timeout: 20000 });
    for (const dark of [false, true]) { await setDark(ui.page, dark); assertRed(await probe(ui.page, sel), `results dark=${dark}`); }
  } finally { await ui.close(); }
});
