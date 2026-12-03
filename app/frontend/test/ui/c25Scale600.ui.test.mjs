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

test('the Use cases tab of a 600 use case run shows the last row title within 3 s (REQ-619 d)', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: RESULTS }, '', { mount });
  try {
    const list = ui.page.getByRole('region', { name: 'Use case list' });
    await list.locator('[data-use-case-row]').first().waitFor({ timeout: 30000 });
    const start = Date.now();
    await list.getByText('Scale case 600', { exact: true }).first().waitFor({ state: 'attached', timeout: 30000 });
    const t1 = Date.now() - start;
    console.log('DIAG frames', JSON.stringify(await ui.page.evaluate(() => new Promise((res) => { const d = []; let last = performance.now(); let muts = 0; const kinds = {}; window.__k = kinds; new MutationObserver((m) => { muts += m.length; for (const x of m) { const k = x.type + ':' + (x.attributeName || '') + ':' + (x.target.nodeType === 1 ? x.target.tagName + '.' + String(x.target.className).slice(0, 40) : 'txt'); kinds[k] = (kinds[k] || 0) + 1; } }).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true }); const f = () => { const n = performance.now(); d.push(Math.round(n - last)); last = n; if (d.length < 8) requestAnimationFrame(f); else res({ d, muts, top: Object.entries(kinds).sort((a, b) => b[1] - a[1]).slice(0, 6) }); }; requestAnimationFrame(f); }))));
    const t2 = Date.now();
    await list.getByText('Scale case 600', { exact: true }).first().evaluate((e) => e.scrollIntoView());
    console.log('DIAG raw scroll', Date.now() - t2);
    await list.getByText('Scale case 600', { exact: true }).first().scrollIntoViewIfNeeded();
    const ms = Date.now() - start;
    console.log('DIAG attached', t1, 'scrolled', ms, 'rows', await list.locator('[data-use-case-row]').count());
    assert.ok(await list.locator('[data-use-case-row]').count() >= 1);
    assert.ok(ms < 3000, `the last row's title shows ${ms} ms after the first row`);
  } finally { await ui.close(); }
});
