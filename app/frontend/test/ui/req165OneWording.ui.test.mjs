import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, toView } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const HOUR = 60 * 60 * 1000;
const ago = (ms) => new Date(Date.now() - ms).toISOString();
const FIGURES = { total: 21, high: 3, meets: 8, below: 13, domains: 2, docs: 0, unread: {}, avg_inspire_score: 6, use_case_titles: [] };
const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const QUALITY_BAR = { found: 21, meets: 8, mode: 'Good' };

test('REQ-165: Monitor and Review word the quality-bar count of one run identically', async () => {
  const monitor = await openUi('monitor', {}, '', { mount: (app) => {
    app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
    app.get('/api/inspire/session', (_req, res) => res.json({ session: {
      session_id: '42', business_name: 'Acme Retail', create_at: ago(HOUR), completed_percent: 100, completed_on: ago(20 * 60 * 1000), last_updated: ago(20 * 60 * 1000),
      processing_status: 'done', results_json: { run_status: 'success', quality_bar: QUALITY_BAR } } }));
    app.get('/api/inspire/steps', (_req, res) => res.json({ steps: [] }));
    app.get('/api/inspire/run-figures', (_req, res) => res.json(FIGURES));
    app.get('/api/run/777', (_req, res) => res.json({ run_id: 777, run_name: 'Inspire Discover', life_cycle_state: 'TERMINATED', result_state: 'SUCCESS',
      start_time: Date.now() - HOUR, end_time: Date.now() - 20 * 60 * 1000, tasks: [] }));
  } });
  let onMonitor;
  try {
    const counts = monitor.page.locator('[data-testid="monitor-bar-counts"]');
    await counts.waitFor({ timeout: 15000 });
    await monitor.page.waitForFunction(() => /\d+ of \d+/.test(document.querySelector('[data-testid="monitor-bar-counts"]')?.textContent || ''), null, { timeout: 15000 });
    onMonitor = (await counts.innerText()).trim();
  } finally { await monitor.close(); }

  const sessions = REVIEW_STATE.sessions.map((s) => (s.session_id === '42' ? { ...s, usecase_overview: FIGURES, results_json: { ...(s.results_json || {}), quality_bar: QUALITY_BAR } } : s));
  const review = await openUi('results', { ...REVIEW_STATE, results: { ...REVIEW_RESULTS, quality_bar: QUALITY_BAR }, sessions }, '', { mount: (app) => {
    app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
    app.get('/api/inspire/run-figures', (_req, res) => res.json(FIGURES));
  } });
  let onReview;
  try {
    await toView(review.page, 'Overview');
    const counts = review.page.locator('[data-testid="quality-bar-counts"]');
    await counts.waitFor({ timeout: 20000 });
    onReview = (await counts.innerText()).trim();
  } finally { await review.close(); }

  assert.match(onMonitor, /^8 of 21 use cases meet your .+ bar$/);
  assert.equal(onReview, onMonitor, 'Review and Monitor show one wording for the same count');
});
