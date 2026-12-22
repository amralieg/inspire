// REQ-231 row guard: a cancelled run is never reported as "cancelled by user" with no owner. A recorded person is named; no record reads "outside".
// Must-fail: a stub of the module that echoes Databricks' "by user" text is caught. Must-keep: the real module passes the same check.
const test = require('node:test');
const assert = require('node:assert/strict');
const real = require('../lib/inspireImplement');

const NOW = Date.parse('2026-11-15T04:00:00Z');
const row = { spec_version: 4, status: 'filling', implement_run_id: '77', job_id: '9001', use_case_id: 'uc1', updated_at: '2026-11-15T03:00:00.000Z' };
const run = { state: { life_cycle_state: 'TERMINATED', result_state: 'CANCELED', state_message: 'Run cancelled by user' } };

function check(I) {
  const named = I.implementStalled(row, run, NOW, { person: 'amr.ali@example.com' });
  assert.match(named.reason, /stopped by amr\.ali@example\.com/);
  const anon = I.implementStalled(row, run, NOW, null);
  assert.equal(anon.ended_by, 'outside');
  assert.doesNotMatch(anon.reason, /by user/);
}

test('REQ-231 must-fail: a module that passes Databricks "cancelled by user" through is caught', () => {
  const broken = { implementStalled: (r, ru) => ({ ended_by: 'user', reason: `the run ended (${ru.state.state_message})` }) };
  assert.throws(() => check(broken));
});

test('REQ-231 must-keep: the real module names the person or reads outside Inspire', () => {
  check(real);
});
