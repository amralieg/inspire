// D-C50-09 (REQ-594): a run whose source tables are all empty gets 200 {skipped, reason, code:'no_records'} from case-plan: every row reads skipped with its reason,
// none offers Retry and the browser logs no console error. D-C50-02: a 200 with neither a plan nor skipped:true still fails the row, with Retry.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { DEFAULTS } from './valueWizardSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const REASON = 'go/inspire found no order in main.sales.orders to plan a value on.';
const sessions = REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, generation_path: '/Workspace/Users/me@example.com/inspire_out', output_language: 'English', mayEdit: true } : s));
const mountWith = (reply) => (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ run: { totals: [], n: 0, n_calculated: 0, n_estimated: 0, n_none: 0, by_verb: [] }, use_cases: {} }));
  app.get('/api/workspace/list', (_req, res) => res.json({ files: [] }));
  app.post('/api/inspire/docs/save', (req, res) => res.json({ path: `${req.body.folder}/${req.body.name}`, name: req.body.name, size: 1 }));
  app.post('/api/inspire/value/case-plan', (_req, res) => res.status(200).json(reply));
};
const settle = async (ui, want) => {
  const end = Date.now() + 30000;
  const rows = ui.page.locator('[data-use-case-row]');
  while (Date.now() < end) {
    if (await ui.page.locator(want).count()) break;
    await new Promise((r) => setTimeout(r, 200));
  }
  return rows;
};

test('D-C50-09: every table empty, the auto run logs 0 console errors, each row reads skipped with its reason and has no Retry', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, sessions, results: REVIEW_RESULTS }, '', { mount: mountWith({ skipped: true, reason: REASON, code: 'no_records' }) });
  try {
    const bad = [];
    ui.page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${r.url()}`); });
    await settle(ui, '[data-value-reason]');
    await new Promise((r) => setTimeout(r, 2000));
    const reasons = await ui.page.locator('[data-value-reason]').allInnerTexts();
    assert.ok(reasons.length > 0, 'at least one row shows its skipped reason');
    assert.ok(reasons.every((t) => t === REASON), JSON.stringify(reasons));
    assert.equal(await ui.page.locator('[data-value-retry]').count(), 0, 'no row offers Retry');
    assert.deepEqual(ui.pageErrors, [], `failed responses: ${bad.join(' | ')}`);
  } finally { await ui.close(); }
});

test('D-C50-02: a 200 with no plan and no skipped:true still fails the row, with Retry', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, sessions, results: REVIEW_RESULTS }, '', { mount: mountWith({}) });
  try {
    await settle(ui, '[data-value-retry]');
    assert.ok(await ui.page.locator('[data-value-retry]').count() > 0, 'a failed row offers Retry');
    assert.match(await ui.page.locator('[data-value-reason]').first().innerText(), /no plan back/);
  } finally { await ui.close(); }
});
