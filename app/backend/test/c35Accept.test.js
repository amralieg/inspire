// c35 (REQ-579): Review's Accept sends no params (only where + session_id); the accept launch must still carry the session's business name.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const PERSON = 'l@example.com';
const launches = () => Object.values(S.state.runJobs).map((job) => job.tasks.find((t) => t.notebook_task).notebook_task.base_parameters);

test('REQ-579: match/accept with the body Review sends (no params) launches with the session business name', async () => {
  S.reset({ notebookPresent: true, knownSessions: ['1001'], ledgerSessions: ['1001'], sessionLaunchers: { 1001: PERSON }, sessionBusiness: { 1001: 'Example Co' } });
  const got = await S.request('POST', '/api/inspire/match/accept', { person: PERSON, body: { inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE, session_id: '1001' } });
  assert.equal(got.status, 200, got.text);
  const sent = launches();
  assert.equal(sent.length, 1);
  assert.equal(sent[0]['19_match_phase'], 'accept');
  assert.equal(sent[0]['00_business_name'], 'Example Co');
});

// C90-ACCEPT-DOUBLE (REQ-1364): a repeat accept while the first accept run still runs starts nothing (409 with that run id); once it ended, a fresh accept starts a new run.
const acceptBody = (id) => ({ inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE, session_id: id, params: { '00_business_name': 'Example Co' } });
const accept = (id) => S.request('POST', '/api/inspire/match/accept', { person: PERSON, body: acceptBody(id) });
const resetFor = (id, runStates, more = []) => S.reset({ notebookPresent: true, knownSessions: [id, ...more], ledgerSessions: [id, ...more], sessionLaunchers: Object.fromEntries([id, ...more].map((s) => [s, PERSON])), runStates });

test('C90-ACCEPT-DOUBLE: a second accept while the first run runs answers 409 with the same run id and starts no second run (must-fail on the base)', async () => {
  resetFor('1101', { 501: 'RUNNING', 502: 'RUNNING' });
  const first = await accept('1101');
  assert.equal(first.status, 200, first.text);
  const again = await accept('1101');
  assert.equal(again.status, 409, again.text);
  assert.equal(again.data.run_id, first.data.run_id);
  assert.equal(launches().length, 1, 'one run');
});

test('C90-ACCEPT-DOUBLE: two accepts pressed together start one run (must-fail on the base)', async () => {
  resetFor('1102', { 501: 'RUNNING', 502: 'RUNNING' });
  const both = await Promise.all([accept('1102'), accept('1102')]);
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409], both.map((r) => r.text).join(' | '));
  assert.equal(launches().length, 1, 'one run');
});

test('C90-ACCEPT-DOUBLE must-keep: a fresh accept after the first run ended starts a new run, and another session is never held', async () => {
  resetFor('1103', { 501: 'RUNNING', 502: 'RUNNING', 503: 'RUNNING' }, ['1104']);
  const first = await accept('1103');
  assert.equal(first.status, 200, first.text);
  assert.equal((await accept('1104')).status, 200, 'another session accepts at once');
  S.state.runStates[first.data.run_id] = { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS' };
  const next = await accept('1103');
  assert.equal(next.status, 200, next.text);
  assert.notEqual(next.data.run_id, first.data.run_id);
  assert.equal(launches().length, 3);
});

test('REQ-1364: while the workspace cannot read the first accept run (a refused read), a repeat accept still answers 409 and starts nothing', async () => {
  resetFor('1105', { 501: 'RUNNING', 502: 'RUNNING' });
  const first = await accept('1105');
  assert.equal(first.status, 200, first.text);
  S.state.respond = (u) => (u.pathname === '/api/2.1/jobs/runs/get' ? { status: 403, data: { error_code: 'PERMISSION_DENIED', message: 'no view' } } : null);
  const again = await accept('1105');
  S.state.respond = null;
  assert.equal(again.status, 409, again.text);
  assert.equal(again.data.run_id, first.data.run_id);
  assert.equal(launches().length, 1, 'one run');
});
