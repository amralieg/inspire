// REQ-579 / REQ-587: a Match run's Monitor shows its input use case boxes from the start, even before the agent has written the run's
// session row (GET /api/inspire/session answers no session while the run is still getting ready). The boxes read match/result, which
// holds the inputs the moment match/start returns, so they must not wait for the session row.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { MATCH_PROGRESS_INPUTS } from './c33WizFixtures.mjs';

test.after(closeBrowser);

const RUN_READ = { status: 200, body: { run_id: 777, life_cycle_state: 'RUNNING', tasks: [] } };
const MONITOR = { mount: (app) => app.get('/api/run/:runId/cancel', (_req, res) => res.json({ allowed: true })) };
const RUNNING = { state: 'running', inputs: MATCH_PROGRESS_INPUTS, reports: [], decisions: [] };

test('REQ-579: no session row yet, the Match run Monitor still shows one Waiting box per input use case (must-fail before the fix)', async () => {
  const ui = await openUi('monitor', { runRead: RUN_READ, inspireSession: null, runSteps: [], matchResult: RUNNING }, '', MONITOR);
  try {
    const boxes = ui.page.locator('[data-match-box]');
    await boxes.first().waitFor({ timeout: 20000 });
    assert.equal(await boxes.count(), MATCH_PROGRESS_INPUTS.length);
    assert.deepEqual((await ui.page.locator('[data-match-status]').allInnerTexts()).map((t) => t.trim()), Array(MATCH_PROGRESS_INPUTS.length).fill('Waiting'));
  } finally { await ui.close(); }
});

test('REQ-579: no session row and match/result state none shows no boxes (must-keep)', async () => {
  const ui = await openUi('monitor', { runRead: RUN_READ, inspireSession: null, runSteps: [] }, '', MONITOR);
  try {
    await ui.page.waitForTimeout(3000);
    assert.equal(await ui.page.locator('[data-match-box]').count(), 0);
  } finally { await ui.close(); }
});
