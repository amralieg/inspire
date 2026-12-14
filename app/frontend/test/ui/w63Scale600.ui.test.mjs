// REQ-806 (W63): a 600 use case run stays usable: Review first paint under 3 s, no long task over 1 s.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing, toView } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);
const N = +(process.env.N || 600);
const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const base = REVIEW_RESULTS.domains[0].use_cases[0];
const many = Array.from({ length: N }, (_, i) => ({ ...base, No: `N${String(Math.floor(i / 20) + 1).padStart(2, '0')}-U${String(i % 20 + 1).padStart(2, '0')}`, 'Use Case Name': `Scale case ${i + 1}`, Name: `Scale case ${i + 1}`, inspire_score: String(1 + (i % 9)) }));
const domains = Array.from({ length: N / 20 }, (_, d) => ({ ...REVIEW_RESULTS.domains[0], name: `Domain ${d + 1}`, use_cases: many.slice(d * 20, d * 20 + 20) }));
const RESULTS = { ...REVIEW_RESULTS, domains };
const ucv = Object.fromEntries(many.map((u, i) => [u.No, { status: 'calculated', amount: 100000 + i * 1000, currency: 'USD', verb: 'CUT COST' }]));
const TOTALS = { run: { totals: [{ currency: 'USD', amount: 1e8, calculated: 1e8, estimated: 0 }], n: N, n_calculated: N, n_estimated: 0, n_measured: 0, n_none: 0, n_shared: 0, by_verb: [{ verb: 'CUT COST', currency: 'USD', amount: 1e8, n: N }] }, use_cases: ucv };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(TOTALS));
};
const probe = (page) => page.addInitScript(() => { window.__lt = []; try { new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true }); } catch {} });
const LONG_TASK_MS = 1000;
test('REQ-806: a 600 use case Review paints its first row within 3 s, no task runs over 1 s, and Overview and Documents stay as responsive', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: RESULTS }, '', { mount, init: probe });
  const longest = () => ui.page.evaluate(() => Math.max(0, ...window.__lt));
  try {
    const t0 = Date.now();
    await ui.page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 });
    const paint = Date.now() - t0;
    assert.ok(paint < 3000, `the first row shows ${paint} ms after the page opened`);
    const list = ui.page.getByRole('region', { name: 'Use case list' });
    await ui.page.getByRole('button', { name: `Show all ${N}` }).click(); // D-C49-04 REQ-AUD-01: the list opens on a shortlist of 20; the first-paint budget above is unchanged
    await list.getByText(`Scale case ${N}`, { exact: true }).first().waitFor({ state: 'attached', timeout: 30000 });
    assert.equal(await list.locator('[data-use-case-row]').count(), N, 'every row is there in the end');
    assert.ok(await longest() < LONG_TASK_MS, `a task of the Use cases tab ran ${await longest()} ms (${await ui.page.evaluate(() => window.__lt.join(","))})`);
    await toView(ui.page, 'Overview');
    await ui.page.locator('[data-overview-panel="documents"]').click();
    await ui.page.waitForTimeout(1500);
    assert.ok(await longest() < LONG_TASK_MS, `a task of Overview or Documents ran ${await longest()} ms`);
  } finally { await ui.close(); }
});

// REQ-806 (C70-DOCSINFO): opened from the list, Review reads results and use case rows from the server; the 600 row use case read is slow (3.5 s here),
// and the first row must not wait on it (the rows paint from results, the use case fields join when they arrive).
const SLOW_UC_MS = 3500;
test('REQ-806: a 600 use case Review opened through the server paints its first row within 3 s while the use case read is still running', async () => {
  const slowMount = (app) => {
    mount(app);
    app.get('/api/inspire/results', (_req, res) => res.json({ results: RESULTS, found: true, pending_artifacts: [] }));
    app.get('/api/inspire/usecases', (_req, res) => setTimeout(() => res.json({ usecases: [], count: 0 }), SLOW_UC_MS));
  };
  const ui = await openUi('results', { ...REVIEW_STATE, results: undefined }, '', { mount: slowMount });
  try {
    const t0 = Date.now();
    await ui.page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 });
    const paint = Date.now() - t0;
    assert.ok(paint < 3000, `the first row shows ${paint} ms after the page opened (the use case read takes ${SLOW_UC_MS} ms)`);
  } finally { await ui.close(); }
});
