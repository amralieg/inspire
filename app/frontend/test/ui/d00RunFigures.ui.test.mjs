// d00_10 (RC7W-W3-05, RC7W-W4-10): one set of run figures; Start card and Review/Overview read the server's one figures function.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, toView } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const FIGURES = { total: 10, high: 6, meets: 5, below: 5, domains: 2, docs: 0, unread: {}, avg_inspire_score: 6, use_case_titles: [] };
const sessions = REVIEW_STATE.sessions.map((s) => (s.session_id === '42' ? { ...s, usecase_overview: FIGURES } : s));
const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/inspire/run-figures', (req, res) => res.json(req.query.session_id === '42' ? FIGURES : {}));
};

test('Start card and Review give the same three figures for one run', async () => {
  const start = await openUi('choose', { ...REVIEW_STATE, sessions }, '', { mount });
  let onStart;
  try {
    const card = start.page.locator('[data-run-counts]').first();
    await card.waitFor({ timeout: 20000 });
    const chip = (key) => card.locator(`[data-run-count="${key}"]`).first().innerText();
    onStart = [await chip('use_cases'), await chip('quality_bar'), await chip('high_priority')].map((t) => Number(t.match(/\d+/)[0]));
  } finally { await start.close(); }
  assert.deepEqual(onStart, [10, 5, 6]);

  const review = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS, sessions }, '', { mount });
  try {
    const { page } = review;
    await toView(page, 'Overview');
    const stat = (label) => page.locator(`[data-stat="${label}"] [data-stat-value]`);
    await stat('Use Cases').waitFor({ timeout: 20000 });
    assert.equal(await stat('Use Cases').innerText(), '10', 'Overview use cases');
    assert.equal(await stat('High Priority').innerText(), '6', 'Overview high priority');
    assert.match(await page.locator('[data-testid="quality-bar-counts"]').innerText(), /^5 of 10 use cases meet/, 'Overview meets the bar');
    await toView(page, 'Use cases');
    await page.getByRole('button', { name: /^More filters/ }).click();
    assert.deepEqual(await page.locator('select[aria-label="Quality bar"] option').allTextContents(),
      ['Quality bar: Any (10)', 'Meets the quality bar (5)', 'Below the quality bar (5)'], 'Review');
  } finally { await review.close(); }
});

test("Runs row of a finished run shows its value box and no 'No progress yet'", async () => {
  const value = { totals: [{ currency: 'USD', amount: 3.1e6, calculated: 3.1e6, estimated: 0 }], n: 3, n_calculated: 3, n_estimated: 0, currency: 'USD' };
  const ui = await openUi('runs', {}, '', { mount: (app) => {
    app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: [{ plan_id: 'p-9', session_id: '5001', domain: 'Alpha', status: 'done' }, { plan_id: 'p-8', session_id: '5002', domain: 'Beta', status: 'cancelled' }] }));
    app.get('/api/inspire/value/totals', (_req, res) => res.json({ runs: [{ session_id: '5001', run_value: value }], all: value }));
  } });
  try {
    const row = ui.page.locator('[data-run-row="p-9"]');
    await row.waitFor({ timeout: 15000 });
    await row.locator('[data-run-value] [data-run-value-box]').waitFor({ timeout: 10000 });
    assert.match(await row.innerText(), /\$3\.1M/);
    assert.doesNotMatch(await ui.page.locator('[data-run-row]').first().innerText() + await ui.page.locator('[data-run-row]').last().innerText(), /No progress yet/);
  } finally { await ui.close(); }
});

test('Overview says what the Use Cases figure counts', async () => {
  const review = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS, sessions }, '', { mount });
  try {
    await toView(review.page, 'Overview');
    await review.page.getByText('Counts every use case this run found, including ones below your bar.').waitFor({ timeout: 20000 });
  } finally { await review.close(); }
});
