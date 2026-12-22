import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILD_IT, closeBrowser, openUi, toSummary } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

// REQ-1253 (PRESENT; walk row R04): pressing "All Good, Build it Now" twice in the same tick starts one build.
// The guard is the wizard's `submitted` latch (ImplementWizard.jsx submit); fx88BuildDialogStays.ui.test.mjs pins it under REQ-486.
// must-keep: the real wizard, two clicks in one tick, one POST to /implement/submit.
// planted: an unguarded client (stub that posts on every press) sends two POSTs, and the same counting check catches it.
test.afterEach(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const STATE = { ...REVIEW_STATE, history: [] };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function open(log) {
  const ui = await openUi('app', structuredClone(STATE), '', { build: null, mount: (app) => {
    app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
    app.get('/api/showcase', (_req, res) => res.json({}));
    app.post('/api/inspire/implement/submit', async (req, res) => {
      log.submits.push(req.body);
      await sleep(1500);
      res.json({ session_id: '42', use_case_id: req.body.spec.use_case_id, spec_version: 1, summary: {}, warnings: [] });
    });
  } });
  const { page } = ui;
  await page.goto(`${page.url().split('#')[0]}#/review/42`).catch(() => {});
  const start = page.getByRole('region', { name: 'Use case list' }).getByRole('button', { name: /^Build MVP$/ }).first();
  await start.waitFor({ timeout: 30000 });
  await start.click();
  await page.getByRole('dialog', { name: /Start Use Case MVP/ }).waitFor({ timeout: 20000 });
  await toSummary(page);
  await page.waitForFunction((label) => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === label && !b.disabled), BUILD_IT, { timeout: 30000 });
  return ui;
}

const oneBuild = (log) => assert.equal(log.submits.length, 1, `${log.submits.length} builds started by a double press, expected one`);

test('REQ-1253 must-keep: two Build it Now clicks in one tick start one build', async () => {
  const log = { submits: [] };
  const ui = await open(log);
  try {
    await ui.page.evaluate((label) => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === label); b.click(); b.click(); }, BUILD_IT);
    await sleep(2500);
    oneBuild(log);
  } finally { await ui.close(); }
});

test('REQ-1253 planted: an unguarded client that posts on every press is caught by the same check', async () => {
  const log = { submits: [] };
  const ui = await open(log);
  try {
    // Stub: the press handler without the latch; each press posts the spec the wizard would send.
    await ui.page.evaluate(async () => {
      const post = () => fetch('/api/inspire/implement/submit', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ spec: { use_case_id: 'N01-U01' } }) });
      await Promise.all([post(), post()]);
    });
    assert.throws(() => oneBuild(log), /2 builds started/);
  } finally { await ui.close(); }
});
