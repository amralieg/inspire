// C47-CUJ-A-L-600 (REQ-619, walk A38): after a search or filter change in a 600 use case run, the first commit mounts at most one chunk of full rows (a deterministic count, no timer), so no task passes 1 s.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);
const N = 600;
const CHUNK = 60; // ROW_CHUNK in components/results/UseCaseRow.jsx
const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const NO_VALUE = { run: { totals: [], n: 0, n_calculated: 0, n_estimated: 0, n_measured: 0, n_none: 0, n_shared: 0, by_verb: [] }, use_cases: {} };
const base = REVIEW_RESULTS.domains[0].use_cases[0];
const many = Array.from({ length: N }, (_, i) => ({ ...base, No: `N${String(i + 1).padStart(3, '0')}-U01`, 'Use Case Name': `Scale case ${i + 1}`, Name: `Scale case ${i + 1}`, inspire_score: String(1 + (i % 9)) }));
const RESULTS = { ...REVIEW_RESULTS, domains: [{ ...REVIEW_RESULTS.domains[0], use_cases: many }] };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(NO_VALUE));
};

test('C47-CUJ-A-L-600: clearing a search of a 600 use case run mounts at most one chunk of full rows in its first commit', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: RESULTS }, '', { mount });
  try {
    const list = ui.page.getByRole('region', { name: 'Use case list' });
    const full = () => list.locator('[data-use-case-row]', { has: ui.page.getByRole('button', { name: /Generate docs/ }) }).count();
    await list.locator('[data-use-case-row]').first().waitFor({ timeout: 30000 });
    await ui.page.getByRole('button', { name: 'Show all 600' }).click(); // D-C49-04 REQ-AUD-01: the list opens on a shortlist of 20
    for (let i = 0; i < 300 && (await full()) < N; i += 1) await ui.page.waitForTimeout(100); // every row is full in the end
    assert.equal(await full(), N, 'every row becomes full in the end');
    const search = ui.page.getByLabel('Search use cases');
    await search.fill('Scale case 6');
    await list.locator('[data-use-case-row]').nth(5).waitFor({ timeout: 30000 });
    await ui.page.evaluate(() => {
      const fullRows = () => [...document.querySelectorAll('[data-use-case-row]')].filter((r) => r.textContent.includes('Generate docs')).length;
      window.__first = null;
      new MutationObserver((_m, ob) => { if (document.querySelectorAll('[data-use-case-row]').length > 150) { window.__first = fullRows(); ob.disconnect(); } }).observe(document.body, { childList: true, subtree: true });
    });
    await search.fill('');
    await ui.page.waitForFunction(() => window.__first !== null, null, { timeout: 30000 });
    const first = await ui.page.evaluate(() => window.__first);
    assert.ok(first <= CHUNK, `${first} full rows mounted in the first commit after clearing the search (at most ${CHUNK})`);
  } finally { await ui.close(); }
});
