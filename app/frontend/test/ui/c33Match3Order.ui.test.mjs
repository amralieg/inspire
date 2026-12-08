// REQ-764: Monitor match tiles are coloured by status (matched green, partly matched blue, matching/waiting yellow, not matched red)
// and ordered green, blue, yellow, red (ties by input_no).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const SESSION = { session_id: '42', business_name: 'Example Co', processing_status: 'running', completed_percent: 40, create_at: '2026-11-28T09:00:00Z' };
const INPUTS = [1, 2, 3, 4].map((n) => ({ input_no: n, name: `Use case ${n}`, description: '' }));
const row = (n, sub, result) => ({ step_id: String(n), session_id: '42', stage_name: 'Match Use Cases', step_name: `Match ${n}`, sub_step_name: sub, status: 'started',
  last_updated: '2026-11-28T09:01:00Z', message: '', progress_increment: 0, result_json: { input_no: n, event_at: '2026-11-28T09:01:00Z', ...result } });
const STEPS = [row(1, 'Error', { status: 'not matched' }), row(2, 'Started', { status: 'matching' }), row(3, 'Complete', { status: 'partly matched', confidence: 60 }),
  row(4, 'Complete', { status: 'matched', confidence: 90 })];
const RUN_READ = { status: 200, body: { run_id: 777, life_cycle_state: 'RUNNING', tasks: [] } };
const MONITOR = { mount: (app) => app.get('/api/run/:runId/cancel', (_req, res) => res.json({ allowed: true })) };

test('REQ-764: tiles are ordered matched, partly matched, matching, not matched and coloured green, blue, yellow, red', async () => {
  const ui = await openUi('monitor', { runRead: RUN_READ, inspireSession: SESSION, runSteps: STEPS, matchResult: { state: 'running', inputs: INPUTS, reports: [], decisions: [] } }, '', MONITOR);
  const { page } = ui;
  try {
    const boxes = page.locator('[data-match-box]');
    await boxes.first().waitFor({ timeout: 20000 });
    await until(async () => (await boxes.count()) === 4, 'four tiles');
    await until(async () => (await page.locator('[data-match-status]').allInnerTexts()).map((t) => t.trim()).join() === 'Matched,Partly matched,Matching,Not matched', 'status order');
    const cls = (n) => page.locator(`[data-match-box="${n}"] [data-match-status]`).evaluate((el) => el.parentElement.className);
    assert.match(await cls(4), /border-success/);
    assert.match(await cls(3), /border-info/);
    assert.match(await cls(2), /border-warning/);
    assert.match(await cls(1), /border-db-red/);
  } finally { await ui.close(); }
});

// C49-CUJ-A: a stored report for an input must not crash the tiles (live walk: "ReferenceError: report is not defined" at MatchMonitorBoxes map).
test('REQ-579: a tile shows the verdict line of its stored report', async () => {
  const reports = [{ input_no: 4, verdict: 'full', confidence: 90, pieces: [] }];
  const ui = await openUi('monitor', { runRead: RUN_READ, inspireSession: SESSION, runSteps: STEPS, matchResult: { state: 'done', inputs: INPUTS, reports, decisions: [] } }, '', MONITOR);
  const { page } = ui;
  try {
    await page.locator('[data-match-box="4"]').waitFor({ timeout: 20000 });
    await until(async () => /Full match . 90% sure/.test(await page.locator('[data-match-box="4"]').innerText()), 'verdict line');
  } finally { await ui.close(); }
});
