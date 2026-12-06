// REQ-806 FR-5 (c44): a session row left active by a run the platform killed reads back failed with the platform's words; rows that are finished cost no run lookup.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const PERSON = 'launcher@example.com';
let SESSION = '9501';
const COLUMNS = ['session_id', 'processing_status', 'completed_percent', 'create_at', 'last_updated', 'completed_on', 'inspire_json', 'results_json', 'business_name'];

let nextRun = 7000;
// Each world has its own run id: the App keeps an ended run for good, so a shared id would carry one test's answer into the next.
const world = (status, runs) => {
  const runId = String(nextRun += 1);
  runs.runId = runId;
  SESSION = `95${runId}`; // the App keeps a session's run id for a short while, so each world is a session of its own
  S.reset({ notebookPresent: true, runStates: {}, sessionLaunchers: { [SESSION]: PERSON } });
  S.state.sqlHook = (sql) => {
    if (/FROM `main`\.`inspire`\.`__inspire_session`/.test(sql) && /SELECT session_id, processing_status/.test(sql)) {
      return S.sqlResult(COLUMNS, [[SESSION, status, '0', null, null, null, null, null, 'Acme']]);
    }
    if (/run_type NOT IN/.test(sql)) return S.sqlResult(['run_id'], [[runId]]);
    return null;
  };
  S.state.respond = (u) => {
    if (u.pathname !== '/api/2.1/jobs/runs/get') return null;
    runs.push(u.searchParams.get('run_id'));
    return { data: { ...runs.state, run_id: Number(runId) } };
  };
};
const ask = () => S.request('GET', `/api/inspire/session?inspire_database=${S.APP_DB}&warehouse_id=wh1&session_id=${SESSION}`, { person: PERSON });
const run = (life, result, message) => ({ run_id: 7001, state: { life_cycle_state: life, result_state: result, state_message: message }, tasks: [] });

test('a ready session whose run the platform killed reads back failed with the platform message, and the ended run is looked up once', async () => {
  const looked = [];
  looked.state = run('INTERNAL_ERROR', 'FAILED', 'Run terminated: the driver ran out of memory');
  world('ready', looked);
  const first = await ask();
  assert.equal(first.status, 200, first.text.slice(0, 300));
  assert.equal(first.data.session.processing_status, 'failed');
  assert.equal(first.data.session.results_json.run_status, 'failed');
  assert.equal(first.data.session.results_json.run_message, 'Run terminated: the driver ran out of memory');
  await ask();
  assert.deepEqual([...looked], [looked.runId], 'an ended run is read once, not on every poll');
});

test('a timed out or cancelled run reads failed; a cancel is named cancelled', async () => {
  const looked = [];
  looked.state = run('TERMINATED', 'CANCELED', 'Run cancelled');
  world('ready', looked);
  const got = await ask();
  assert.equal(got.data.session.processing_status, 'failed');
  assert.equal(got.data.session.results_json.run_failure_kind, 'cancelled');
});

test('a ready session whose run is still running or finished well stays ready', async () => {
  for (const state of [run('RUNNING', null, ''), run('TERMINATED', 'SUCCESS', '')]) {
    const looked = [];
    looked.state = state;
    world('ready', looked);
    const got = await ask();
    assert.equal(got.data.session.processing_status, 'ready');
    assert.equal(got.data.session.results_json, null);
  }
});

test('a finished row (done or failed) never costs a run lookup', async () => {
  for (const status of ['done', 'failed']) {
    const looked = [];
    looked.state = run('INTERNAL_ERROR', 'FAILED', 'x');
    world(status, looked);
    const got = await ask();
    assert.equal(got.data.session.processing_status, status);
    assert.deepEqual([...looked], []);
  }
});
