// REQ-629: a run read that shows a terminal state refreshes the job's value tags once; a run still going does not.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const runParams = (sid) => ({ params: { '00_business_name': 'Acme', '02_inspire_database': S.APP_DB, '14_session_id': sid, '15_operation': 'Discover Use Cases' } });
const updates = () => S.state.calls.filter((c) => c.path === '/api/2.1/jobs/update');

function world(runId, runState) {
  S.reset({ notebookPresent: true, runStates: { [runId]: runState } });
  S.state.nextRunId = runId;
  const answer = (cols, rows) => ({ statement_id: 's', status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: cols.map((name) => ({ name })) } }, result: { data_array: rows } });
  S.state.sqlHook = (sql) => (/^\s*SELECT run_id, session_id, inspire_database, launched_by/.test(sql) ? answer(['run_id', 'session_id', 'inspire_database', 'launched_by'], [[String(runId), String(runId) + '1', S.APP_DB, 'launcher@example.com']]) : /SELECT DISTINCT CAST\(job_id AS STRING\)/.test(sql) ? { statement_id: 's', status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: [{ name: 'job_id' }] } }, result: { data_array: [['77']] } } : null);
  S.state.respond = (u) => {
    if (u.pathname === '/api/2.1/jobs/get') return { data: { job_id: 77, settings: { tags: { dbx_inspire_ai_provisional_value_at_stake_thousands: '999' } } } };
    if (u.pathname === '/api/2.1/jobs/update') return { data: {} };
    return null;
  };
}

test('REQ-629: reading a finished run rewrites the stale value tags on its job, once', async () => {
  world(931, { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS' });
  const launched = await S.request('POST', '/api/run', { person: 'launcher@example.com', body: runParams('9301') });
  assert.equal(launched.status, 200, launched.text);
  for (let i = 0; i < 2; i += 1) assert.equal((await S.request('GET', '/api/run/931', { person: 'launcher@example.com' })).status, 200);
  await new Promise((r) => setTimeout(r, 500));
  assert.equal(updates().length, 1, 'one tag update for the finished run, not one per poll');
});

test('REQ-629: reading a run that is still going does not touch the job tags', async () => {
  world(932, { life_cycle_state: 'RUNNING' });
  const launched = await S.request('POST', '/api/run', { person: 'launcher@example.com', body: runParams('9302') });
  assert.equal(launched.status, 200, launched.text);
  assert.equal((await S.request('GET', '/api/run/932', { person: 'launcher@example.com' })).status, 200);
  await new Promise((r) => setTimeout(r, 500));
  assert.equal(updates().length, 0);
});
