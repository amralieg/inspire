// REQ-619 (RC11J-scale600-02): the Use cases tab of a 600 use case run renders every row and shows the last row's title within 3 s.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const N = 600;
const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const NO_VALUE = { run: { totals: [], n: 0, n_calculated: 0, n_estimated: 0, n_measured: 0, n_none: 0, n_shared: 0, by_verb: [] }, use_cases: {} };
const base = REVIEW_RESULTS.domains[0].use_cases[0];
const many = Array.from({ length: N }, (_, i) => ({ ...base, No: `N${String(i + 1).padStart(3, '0')}-U01`, 'Use Case Name': `Scale case ${i + 1}`, Name: `Scale case ${i + 1}`, inspire_score: String(1 + (i % 9)) }));
const RESULTS = { ...REVIEW_RESULTS, domains: [{ ...REVIEW_RESULTS.domains[0], use_cases: many }] };

function mount(app) {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(NO_VALUE));
}

test('DIAG the Use cases tab of a 600 use case run shows the last row title within 3 s (REQ-619 d)', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: RESULTS }, '', { mount });
  try {
    const list = ui.page.getByRole('region', { name: 'Use case list' });
    await list.locator('[data-use-case-row]').first().waitFor({ timeout: 30000 });
    await ui.page.evaluate(() => { window.__lt = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ entryTypes: ['longtask'] }); window.__t0 = performance.now(); });
    const start = Date.now(); const tl = []; const iv = setInterval(async () => { try { tl.push([Date.now() - start, await ui.page.evaluate(() => [window.__rp || 0, window.__rr || 0, window.__rm || 0, window.__pm || 0, window.__bu || 0, document.querySelectorAll('[data-use-case-row]').length])]); } catch {} }, 150);
    await list.getByText('Scale case 600', { exact: true }).first().waitFor({ state: 'attached', timeout: 30000 });
    const tAtt = Date.now() - start; await list.getByText('Scale case 600', { exact: true }).first().scrollIntoViewIfNeeded(); console.log('DIAGT attach=' + tAtt + ' scrolled=' + (Date.now() - start));
    const ms = Date.now() - start; clearInterval(iv); console.log('DIAGD ' + JSON.stringify(await ui.page.evaluate(() => window.__d))); console.log('DIAGLT ' + JSON.stringify(await ui.page.evaluate(() => [window.__t0, window.__lt]))); console.log('DIAGL ' + JSON.stringify(await ui.page.evaluate(() => [window.__rl, window.__pt]))); console.log('DIAGB ' + JSON.stringify(await ui.page.evaluate(() => window.__bs))); console.log('DIAGTL ' + JSON.stringify(tl));
    assert.ok(await list.locator('[data-use-case-row]').count() >= 1);
    assert.ok(ms < 3000, `the last row's title shows ${ms} ms after the first row`);
  } finally { await ui.close(); }
});
