const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const launchBody = (n) => ({ params: { '00_business_name': 'Acme', '02_inspire_database': S.APP_DB, '14_session_id': String(9100 + n), '15_operation': 'Discover Use Cases' } });

test('D-RUNAS-4B: in a schema-mode install the installer and two other App users each start a run, and every run is submitted as the App identity', async () => {
  S.reset({ notebookPresent: true, runStates: { 941: 'RUNNING', 942: 'RUNNING', 943: 'RUNNING' } });
  const people = ['installer@example.com', 'other@example.com', 'third@example.com'];
  for (const [i, person] of people.entries()) {
    S.state.nextRunId = 941 + i;
    const r = await S.request('POST', '/api/run', { person, body: launchBody(i) });
    assert.equal(r.status, 200, `${person}: ${r.text}`);
  }
  const submits = S.state.calls.filter((c) => c.path === '/api/2.1/jobs/run-now');
  assert.equal(submits.length, 3);
  assert.deepEqual([...new Set(submits.map((c) => c.token))], [S.APP_TOKEN]);
  assert.ok(submits.every((c) => c.token !== S.PERSON_TOKEN));
});

test('D-RUNAS-4B must-fail: a launch that used the person token would be caught by the same assertion', () => {
  const asPerson = [{ token: 'a' }, { token: 'b' }];
  assert.notDeepEqual([...new Set(asPerson.map((c) => c.token))], [S.APP_TOKEN]);
});
