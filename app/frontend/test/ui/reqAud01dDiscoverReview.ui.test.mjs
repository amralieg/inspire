// REQ-AUD-01d: the Discover step cannot make the run review, so Results and the Monitor fire POST /api/inspire/value/run-review once per session
// when the saved answers hold an origin 'discover' row and no __run_review__ row; with no discover row it is never fired.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { mountReview, SCORED } from './req512Support.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { RUN_REVIEW_ROUTE } from '../../src/lib/valueBulk.js';

test.after(closeBrowser);

const base = SCORED.domains[0].use_cases[0];
const useCases = [{ id: base.No, use_case: base.Name, name_with_technique: base.Name, primary_table: base['Tables Involved'], tables_involved: base['Tables Involved'] }];
const rowOf = (origin) => ({ version: 1, saved_at: '2026-11-20T10:00:00Z', answers: { shape: 2, calculated: false, source: 'defaults', ...(origin ? { origin } : {}) },
  yearly: { verb: 'INCREASE REVENUE', period: 'Per Year', calculated: false, total: { unit: 'USD', amount: 500000 }, entries: [] } });
const SESSION = { session_id: '42', business_name: 'Example Co', processing_status: 'running', completed_percent: 40, create_at: '2026-11-28T09:00:00Z', mayEdit: true };
const RUN_READ = { status: 200, body: { run_id: 777, life_cycle_state: 'RUNNING', tasks: [] } };

const open = (page, row) => {
  const hits = [];
  const mount = (app) => {
    if (page === 'results') mountReview(app);
    else app.get('/api/run/:runId/cancel', (_req, res) => res.json({ allowed: true }));
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: row ? { [base.No]: row } : {} }));
    app.post(RUN_REVIEW_ROUTE, (req, res) => { hits.push(req.body); res.json({ review: {} }); });
  };
  const state = page === 'results' ? { ...REVIEW_STATE, useCases, results: SCORED } : { runRead: RUN_READ, inspireSession: SESSION, runSteps: [] };
  return openUi(page, state, '', { mount }).then((ui) => ({ ui, hits }));
};
const settle = (ui) => ui.page.waitForTimeout(3000);

for (const page of ['results', 'monitor']) {
  test(`${page}: one discover row and no review row fire the run review exactly once, not again after re-renders`, async () => {
    const { ui, hits } = await open(page, rowOf('discover'));
    try {
      await settle(ui);
      assert.equal(hits.length, 1);
      assert.equal(hits[0].session_id, '42');
      await ui.page.keyboard.press('End');
      await settle(ui);
      assert.equal(hits.length, 1);
    } finally { await ui.close(); }
  });
  test(`${page}: with no discover row the run review is never fired`, async () => {
    for (const row of [rowOf(''), rowOf('person'), null]) {
      const { ui, hits } = await open(page, row);
      try {
        await settle(ui);
        assert.equal(hits.length, 0);
      } finally { await ui.close(); }
    }
  });
}
