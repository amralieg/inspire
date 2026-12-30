// REQ-231: a cancelled build run reads failed with failure kind 'cancelled' and never says "by user" (no person is named by the platform).
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const PERSON = 'launcher@example.com';
const SESSION = '9631';
const COLUMNS = ['session_id', 'processing_status', 'completed_percent', 'create_at', 'last_updated', 'completed_on', 'inspire_json', 'results_json', 'business_name'];

test('a cancelled run reads failed/cancelled and its message does not say "by user"', async () => {
  S.reset({ notebookPresent: true, runStates: {}, sessionLaunchers: { [SESSION]: PERSON } });
  S.state.sqlHook = (sql) => {
    if (/FROM `main`\.`inspire`\.`__inspire_session`/.test(sql) && /SELECT session_id, processing_status/.test(sql)) {
      return S.sqlResult(COLUMNS, [[SESSION, 'ready', '0', null, null, null, null, null, 'Acme']]);
    }
    if (/run_type NOT IN/.test(sql)) return S.sqlResult(['run_id'], [['7631']]);
    return null;
  };
  S.state.respond = (u) => (u.pathname === '/api/2.1/jobs/runs/get'
    ? { data: { run_id: 7631, state: { life_cycle_state: 'TERMINATED', result_state: 'CANCELED', state_message: 'Run cancelled by user' } } }
    : null);
  const got = await S.request('GET', `/api/inspire/session?inspire_database=${S.APP_DB}&warehouse_id=wh1&session_id=${SESSION}`, { person: PERSON });
  assert.equal(got.data.session.processing_status, 'failed');
  assert.equal(got.data.session.results_json.run_failure_kind, 'cancelled');
  assert.doesNotMatch(got.data.session.results_json.run_message, /by user/i);
});
