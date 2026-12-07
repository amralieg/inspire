// REQ-764: the Match Monitor tiles sort live: matched (green), partly matched (blue), still matching / waiting (yellow), not matched (red).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { MATCH_PROGRESS_INPUTS, MATCH_STEP_ROWS } from './c33WizFixtures.mjs';

test.after(closeBrowser);

const SESSION = { session_id: '42', business_name: 'Example Co', processing_status: 'running', completed_percent: 40, create_at: '2026-11-28T09:00:00Z' };
const RUNNING = { state: 'running', inputs: MATCH_PROGRESS_INPUTS, reports: [], decisions: [] };
const RUN_READ = { status: 200, body: { run_id: 777, life_cycle_state: 'RUNNING', tasks: [] } };
const MONITOR = { mount: (app) => app.get('/api/run/:runId/cancel', (_req, res) => res.json({ allowed: true })) };

test('REQ-764: Match Monitor tiles are ordered matched, partly matched, matching, not matched (must-fail on the base)', async () => {
  // Fixture verdicts by input: 1 matched, 2 partly matched, 3 not matched, 4 matching, 5 waiting. Swap so input order differs from tile order.
  const swap = { 1: 3, 2: 4, 3: 1, 4: 2 };
  const rows = MATCH_STEP_ROWS.map((r) => ({ ...r, step_name: `Match ${swap[r.result_json.input_no]}`, result_json: { ...r.result_json, input_no: swap[r.result_json.input_no] } }));
  const ui = await openUi('monitor', { runRead: RUN_READ, inspireSession: SESSION, runSteps: rows, matchResult: RUNNING }, '', MONITOR);
  try {
    const boxes = ui.page.locator('[data-match-box]');
    await boxes.first().waitFor({ timeout: 20000 });
    const order = async () => boxes.evaluateAll((els) => els.map((el) => `${el.getAttribute('data-match-box')}:${el.querySelector('[data-match-status]').textContent.trim()}`));
    const want = ['3:Matched', '4:Partly matched', '2:Matching', '5:Waiting', '1:Not matched'];
    const deadline = Date.now() + 15000;
    let got = await order();
    while (got.join() !== want.join() && Date.now() < deadline) { await ui.page.waitForTimeout(300); got = await order(); }
    assert.deepEqual(got, want);
  } finally { await ui.close(); }
});
