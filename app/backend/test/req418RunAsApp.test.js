const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

test('REQ-418: a run a person launches is submitted with the App service principal token, never the person token', async () => {
  S.reset({ notebookPresent: true, runStates: { 931: 'RUNNING' } });
  S.state.nextRunId = 931;
  const launched = await S.request('POST', '/api/run', { person: 'launcher@example.com', body: { params: { '00_business_name': 'Acme', '02_inspire_database': S.APP_DB, '14_session_id': '9031', '15_operation': 'Discover Use Cases' } } });
  assert.equal(launched.status, 200, launched.text);
  const submits = S.state.calls.filter((c) => c.path === '/api/2.1/jobs/run-now');
  assert.equal(submits.length, 1);
  assert.equal(submits[0].token, S.APP_TOKEN);
  assert.notEqual(submits[0].token, S.PERSON_TOKEN);
});
