// REQ-764 (c59 ft06a): Match Monitor shows one tile per typed use case, yellow while still matching, and the tiles re-sort LIVE
// (no reload) to green, blue, yellow, red as the statuses change.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const SESSION = { session_id: '42', business_name: 'Example Co', processing_status: 'running', completed_percent: 40, create_at: '2026-11-28T09:00:00Z' };
const INPUTS = [1, 2, 3, 4].map((n) => ({ input_no: n, name: `Use case ${n}`, description: '' }));
const row = (n, sub, status, confidence) => ({ step_id: String(n), session_id: '42', stage_name: 'Match Use Cases', step_name: `Match ${n}`, sub_step_name: sub, status: 'started',
  last_updated: '2026-11-28T09:01:00Z', message: '', progress_increment: 0, result_json: { input_no: n, event_at: '2026-11-28T09:01:00Z', status, confidence } });
const ALL_MATCHING = [1, 2, 3, 4].map((n) => row(n, 'Started', 'matching'));
const SETTLED = [row(1, 'Error', 'not matched'), row(2, 'Started', 'matching'), row(3, 'Complete', 'partly matched', 60), row(4, 'Complete', 'matched', 90)];
const RUN_READ = { status: 200, body: { run_id: 777, life_cycle_state: 'RUNNING', tasks: [] } };

test('REQ-764: one yellow tile per typed use case, then the tiles re-sort live to green, blue, yellow, red', async () => {
  let steps = ALL_MATCHING;
  const mount = (app) => {
    app.get('/api/run/:runId/cancel', (_req, res) => res.json({ allowed: true }));
    app.get('/api/inspire/steps', (_req, res) => res.json({ steps, count: steps.length }));
  };
  const ui = await openUi('monitor', { runRead: RUN_READ, inspireSession: SESSION, runSteps: ALL_MATCHING, matchResult: { state: 'running', inputs: INPUTS, reports: [], decisions: [] } }, '', { mount });
  const { page } = ui;
  try {
    const boxes = page.locator('[data-match-box]');
    await boxes.first().waitFor({ timeout: 20000 });
    await until(async () => (await boxes.count()) === INPUTS.length, 'one tile per typed use case');
    const cls = (n) => page.locator(`[data-match-box="${n}"] [data-match-status]`).evaluate((el) => el.parentElement.className);
    for (const n of [1, 2, 3, 4]) assert.match(await cls(n), /border-warning/, `use case ${n} is yellow while still matching`);
    steps = SETTLED; // the run moves on; the page must re-sort without a reload
    await until(async () => (await page.locator('[data-match-status]').allInnerTexts()).map((t) => t.trim()).join() === 'Matched,Partly matched,Matching,Not matched', 'live re-sort', 60000);
    assert.deepEqual(await boxes.evaluateAll((els) => els.map((e) => e.getAttribute('data-match-box'))), ['4', '3', '2', '1']);
    assert.match(await cls(4), /border-success/);
    assert.match(await cls(3), /border-info/);
    assert.match(await cls(2), /border-warning/);
    assert.match(await cls(1), /border-db-red/);
  } finally { await ui.close(); }
});
