// REQ-E2E-02 (W82): Review lists the run's own folder with a bounded number of calls, and the MVP wizard load ends in an error with Try again.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, toDocuments } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const GENERATED = '/Workspace/Users/me@example.com/inspire_out';
const ROOT = `${GENERATED}/acme`;
const sessions = REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, generation_path: GENERATED, output_language: 'English' } : s));

test('REQ-E2E-02: Review open on a folder holding 300 old run folders makes at most 10 list calls', async () => {
  const lists = [];
  const mount = (app) => {
    app.get('/api/workspace/list', (req, res) => {
      const path = String(req.query.path || '');
      lists.push(path);
      // Every folder holds 3 more folders, so a full crawl never ends.
      const n = /\/acme\/?$/.test(path) ? 300 : 3;
      res.json({ files: Array.from({ length: n }, (_, i) => ({ name: `run_${i}`, path: `${path.replace(/\/$/, '')}/run_${i}`, is_directory: true })) });
    });
  };
  const ui = await openUi('results', { ...REVIEW_STATE, sessions, results: REVIEW_RESULTS }, '', { mount });
  try {
    await toDocuments(ui.page);
    await ui.page.waitForTimeout(4000);
    assert.ok(lists.length >= 1, 'the run folder is listed');
    assert.ok(lists.length <= 10, `${lists.length} list calls`);
    assert.ok(lists.every((p) => p.startsWith(ROOT)), 'only this run\'s folder is listed');
  } finally { await ui.close(); }
});

test('REQ-E2E-02: a context read that never answers shows a plain error with Try again, and Try again loads the wizard', async () => {
  let hold = true;
  const ui = await openUi('wizard', { me: { userName: 'owner@example.com', displayName: 'Owner' } }, '', {
    init: async (page) => {
      await page.addInitScript(() => { window.__wizardLoadTimeoutMs = 1500; });
      await page.route('**/api/inspire/implement/context?*', async (route) => { if (hold) return; await route.continue(); });
    },
  });
  const { page } = ui;
  try {
    await page.locator('[data-wizard-load-error]').waitFor({ timeout: 10000 });
    assert.match(await page.locator('[data-wizard-load-error]').innerText(), /did not load in time/);
    assert.equal(await page.getByText('Loading the use case').count(), 0);
    hold = false;
    await page.getByRole('button', { name: 'Try again' }).click();
    await page.locator('[data-wizard-load-error]').waitFor({ state: 'detached', timeout: 15000 });
    await page.getByText('Loading the use case').waitFor({ state: 'detached', timeout: 15000 });
  } finally { await ui.close(); }
});
