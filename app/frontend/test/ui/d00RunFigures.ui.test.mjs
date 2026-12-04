// d00_10 (RC7W-W3-05, RC7W-W4-10): one set of run figures; Start card and Review/Overview read the server's one figures function.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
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
    const stat = (label) => review.page.locator(`[aria-label="Figures of this run"] [data-stat="${label}"] [data-stat-value]`);
    await review.page.getByText('Meets the quality bar (5)').waitFor({ state: 'attached', timeout: 20000 });
    assert.equal(Number(await stat('Use Cases').innerText()), 10, 'Overview use cases');
    assert.equal(Number(await stat('High Priority').innerText()), 6, 'Overview high priority');
    assert.equal(await review.page.locator('option', { hasText: 'Meets the quality bar (5)' }).count(), 1, 'Review meets the bar');
  } finally { await review.close(); }
});
