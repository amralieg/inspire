// REQ-806 item 7 (FR-1, FR-2, FR-5): a run that the platform ended, or the user cancelled, reads back as a named state with the platform's plain words.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const PERSON = 'launcher@example.com';
const launch = async (runId) => {
  S.state.nextRunId = runId;
  const got = await S.request('POST', '/api/run', { person: PERSON, body: { params: { '00_business_name': 'Acme', '02_inspire_database': S.APP_DB, '14_session_id': `9${runId}`, '15_operation': 'Discover Use Cases' } } });
  assert.equal(got.status, 200, got.text.slice(0, 300));
};
const ended = (runId, life, result, message) => (u) => (u.pathname === '/api/2.1/jobs/runs/get' && u.searchParams.get('run_id') === String(runId)
  ? { data: { run_id: runId, state: { life_cycle_state: life, result_state: result, state_message: message }, tasks: [] } } : null);

test('FR-5: a run the platform killed (out of memory, timeout) reads back as ended with the platform words, never as running', async () => {
  S.reset({ notebookPresent: true, runStates: {} });
  await launch(821);
  S.state.respond = ended(821, 'INTERNAL_ERROR', 'FAILED', 'Run terminated: the driver ran out of memory');
  const killed = await S.request('GET', '/api/run/821', { person: PERSON });
  assert.equal(killed.status, 200, killed.text.slice(0, 300));
  assert.equal(killed.data.life_cycle_state, 'INTERNAL_ERROR');
  assert.equal(killed.data.result_state, 'FAILED');
  assert.equal(killed.data.state_message, 'Run terminated: the driver ran out of memory');
  S.state.respond = ended(821, 'TERMINATED', 'TIMEDOUT', 'The run timed out');
  const timed = await S.request('GET', '/api/run/821', { person: PERSON });
  assert.equal(timed.data.result_state, 'TIMEDOUT');
  assert.equal(timed.data.state_message, 'The run timed out');
});

test('FR-2: a run the user cancelled reads back as canceled', async () => {
  S.reset({ notebookPresent: true, runStates: {} });
  await launch(822);
  S.state.respond = ended(822, 'TERMINATED', 'CANCELED', 'Run cancelled');
  const got = await S.request('GET', '/api/run/822', { person: PERSON });
  assert.equal(got.data.result_state, 'CANCELED');
  assert.equal(got.data.state_message, 'Run cancelled');
});

test('FR-1: a run whose record the platform no longer has answers a plain 404 that names the run, not a running state', async () => {
  S.reset({ notebookPresent: true, runStates: {} });
  await launch(823);
  delete S.state.runStates[823];
  S.state.respond = null;
  const gone = await S.request('GET', '/api/run/823', { person: PERSON });
  assert.equal(gone.status, 404, gone.text.slice(0, 300));
  assert.match(gone.data.error || gone.text, /823/);
  assert.equal(gone.data.life_cycle_state, undefined);
});

test('FR-5 OPEN (needs a product decision): a session row left "ready" by a run the platform killed is not yet settled by the App', { skip: 'FR-5: whether the App writes failed on the row or only overlays it on read is a product decision; reported OPEN' }, () => {});
