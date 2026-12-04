// RC7W-W6-01: the build wizard closes on the first answer that carries the build id (the queued row), not on the slow submit answer.
// RC7W-W6-04: a reload of the Build page keeps the last build list; "Loading the build" shows on the first load only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILD_IT, closeBrowser, openUi, toSummary, until } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { built } from './implementFixtures.js';

test.afterEach(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const base = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
};

test('build wizard closes on the queued answer', async () => {
  const log = { submits: [], answered: false };
  const mount = (app) => {
    base(app);
    app.post('/api/inspire/implement/submit', async (req, res) => {
      log.submits.push(req.body);
      await sleep(25000);
      log.answered = true;
      res.json({ session_id: '42', use_case_id: req.body.spec.use_case_id, spec_version: 1, summary: {}, warnings: [] });
    });
    app.get('/api/inspire/implement/history', (_req, res, next) => {
      if (!log.submits.length) return next();
      const now = new Date().toISOString();
      const spec = log.submits[0].spec;
      return res.json({ latest: [{ use_case_id: spec.use_case_id, session_id: '42', spec_version: 1, status: 'queued', created_at: now, updated_at: now, spec_json: JSON.stringify(spec) }], notebook_run: null, notebook_run_error: '' });
    });
  };
  const ui = await openUi('app', { ...REVIEW_STATE, history: [] }, '', { mount, build: null });
  const { page } = ui;
  try {
    await page.goto(`${page.url().split('#')[0]}#/review/42`).catch(() => {});
    const start = page.getByRole('region', { name: 'Use case list' }).getByRole('button', { name: /^Build MVP$/ }).first();
    await start.waitFor({ timeout: 30000 });
    await start.click();
    await page.getByRole('dialog', { name: /Start Use Case MVP/ }).waitFor({ timeout: 20000 });
    await toSummary(page);
    await page.waitForFunction((label) => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === label && !b.disabled), BUILD_IT, { timeout: 30000 });
    await page.getByRole('button', { name: BUILD_IT, exact: true }).click();
    await until(() => log.submits.length === 1, 'one build submitted');
    await page.waitForFunction(() => !document.querySelector('[data-build-starting]') && !document.querySelector('[role="dialog"][aria-label*="Start Use Case MVP"]'), null, { timeout: 12000 });
    assert.equal(log.answered, false, 'the wizard closed before the slow submit answered');
  } finally {
    await ui.close();
  }
});

test('a reload keeps the build list', async () => {
  const row = built({ spec_version: 2, status: 'building_outputs', updated_at: new Date().toISOString() });
  let held = null;
  const mount = (app) => {
    base(app);
    app.get('/api/inspire/implement/history', async (_req, res) => {
      if (held) await held;
      res.json({ latest: [row], notebook_run: null });
    });
  };
  const ui = await openUi('app', { ...REVIEW_STATE, history: [row] }, '', { mount });
  const { page } = ui;
  try {
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => { window.location.hash = '#/build/42/N01-U01'; });
    await page.getByText('1 MVP building now', { exact: true }).waitFor({ timeout: 20000 });
    let release = () => {};
    held = new Promise((resolve) => { release = resolve; });
    await page.evaluate(() => { window.location.hash = '#/review/42'; });
    await page.getByRole('region', { name: 'Use case list' }).waitFor({ timeout: 20000 });
    await page.evaluate(() => { window.location.hash = '#/build/42/N01-U01'; });
    await page.locator('[data-implement-page]').waitFor({ timeout: 20000 });
    await page.waitForTimeout(800);
    assert.equal(await page.getByText('Loading the build...', { exact: false }).count(), 0, 'the last list stays while the reload answers');
    release();
    await page.getByText('1 MVP building now', { exact: true }).waitFor({ timeout: 20000 });
  } finally {
    await ui.close();
  }
});
