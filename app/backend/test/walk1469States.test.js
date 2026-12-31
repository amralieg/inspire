'use strict';
// REQ-1469: walk1469 reads the run outcomes from the status body (runs.runs[].state), not from /live, which lists active runs by life-cycle state only.
const test = require('node:test');
const assert = require('node:assert/strict');

test('REQ-1469: run outcomes come from the status body; /live never carries a result_state (must-fail on the base: no such helper, the walk always read 0 runs)', async () => {
  const { runStatesOf } = await import('../../scripts/live_walk/walk1469States.mjs');
  const status = { runs: { ok: true, runs: [{ run_id: 1, state: 'SUCCESS' }, { run_id: 2, state: 'FAILED' }, { run_id: 3, state: '' }] } };
  assert.deepEqual(runStatesOf(status), ['SUCCESS', 'FAILED']);
});

test('REQ-1469: a status body with no runs block, or an unreadable one, reads as no runs', async () => {
  const { runStatesOf } = await import('../../scripts/live_walk/walk1469States.mjs');
  assert.deepEqual(runStatesOf({}), []);
  assert.deepEqual(runStatesOf({ runs: { ok: false, error: 'x', runs: [] } }), []);
  assert.deepEqual(runStatesOf(null), []);
});

test('REQ-1469: the cleanup posts to the uninstall-one route and a refusal keeps the answer text (must-fail on the base: neither export existed, the row read only "uninstall 403")', async () => {
  const { UNINSTALL_PATH, uninstallFailure } = await import('../../scripts/live_walk/walk1469States.mjs');
  assert.equal(UNINSTALL_PATH, '/api/inspire/implement/uninstall-one');
  assert.deepEqual(uninstallFailure({ status: 403, text: 'User does not have SELECT on Table x' }, 'ready'), ['uninstall 403 User does not have SELECT on Table x ready']);
});

test('REQ-1469: a version still running at the wait limit reports its status, steps and run ids (must-fail on the base: no waitingDetail, the row said only WAITING)', async () => {
  const { waitingDetail } = await import('../../scripts/live_walk/walk1469States.mjs');
  const d = waitingDetail({ status: 'running', latest: { status_message: 'building' }, steps: [{ name: 'readiness', state: 'RUNNING' }], runs: { runs: [{ run_id: 7, state: 'PENDING' }] } });
  assert.match(d, /status running/); assert.match(d, /building/); assert.match(d, /readiness=RUNNING/); assert.match(d, /7:PENDING/);
  assert.match(waitingDetail(null), /^WAITING/);
});

test('REQ-1469: a status body with no latest version reads as no version and names the HTTP answer (must-fail on the base: no noVersion, read-only waited the full limit on an empty body)', async () => {
  const { noVersion, noVersionDetail } = await import('../../scripts/live_walk/walk1469States.mjs');
  assert.equal(noVersion({ status: 200, json: { latest: null, steps: [], runs: {} } }), true);
  assert.equal(noVersion({ status: 404, json: {} }), true);
  assert.equal(noVersion({ status: 200, json: { latest: { status: 'running' } } }), false);
  assert.match(noVersionDetail({ status: 404, text: 'not found' }), /answered 404 with not found/);
});

test('REQ-1469: a 401 or 403 status answer is a refusal, not "no version" (must-fail on the base: no statusRefused, wk53r14 and wk53r16 read the pinned-database 403 as an empty status)', async () => {
  const { statusRefused } = await import('../../scripts/live_walk/walk1469States.mjs');
  assert.equal(statusRefused({ status: 403, json: {} }), true);
  assert.equal(statusRefused({ status: 401, json: {} }), true);
  assert.equal(statusRefused({ status: 200, json: {} }), false);
  assert.equal(statusRefused({ status: 404, json: {} }), false);
});
