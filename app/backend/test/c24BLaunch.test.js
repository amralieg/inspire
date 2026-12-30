// c24_blaunch B-05: a run that is already submitted is answered at once. The business-profile link and the launcher name never hold the answer,
// and the run read names the person who started it (the run itself is the App's service principal, REQ-418).
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const SETTINGS = { version: 1, params: { '00_business_name': 'Acme' }, tableScopes: {}, priorityChecks: {}, relationships: 'keep' };
const runParams = (sid) => ({ params: { '00_business_name': 'Acme', '02_inspire_database': S.APP_DB, '14_session_id': sid, '15_operation': 'Discover Use Cases' } });

test('B-05: a profile link that never answers does not hold the launch answer; the run id and a warning come back (must-fail)', async () => {
  S.reset({ notebookPresent: true, runStates: { 901: 'PENDING' } });
  const saved = await S.request('POST', '/api/inspire/profiles', { person: 'launcher@example.com', body: { name: 'Acme retail', spec: SETTINGS } });
  assert.equal(saved.status, 200, saved.text);
  S.state.nextRunId = 901;
  S.state.holdFetch = () => /__inspire_profile/.test(S.state.calls[S.state.calls.length - 1].statement);
  const answer = await Promise.race([
    S.request('POST', '/api/run', { person: 'launcher@example.com', body: { ...runParams('9001'), profile_id: saved.data.profile.profile_id } }),
    new Promise((resolve) => setTimeout(() => resolve({ status: 'still waiting after 20 s' }), 20000)),
  ]);
  assert.equal(answer.status, 200, `the launch answer came back: ${answer.status}`);
  assert.equal(String(answer.data.run_id), '901');
  assert.match((answer.data.warnings || []).join(' '), /business profile/i);
});

test('REQ-1217: a stuck profile link answers the launch inside the 2.5 s start bound', async () => {
  S.reset({ notebookPresent: true, runStates: { 904: 'PENDING' } });
  const saved = await S.request('POST', '/api/inspire/profiles', { person: 'launcher@example.com', body: { name: 'Acme retail', spec: SETTINGS } });
  assert.equal(saved.status, 200, saved.text);
  S.state.nextRunId = 904;
  S.state.holdFetch = () => /__inspire_profile/.test(S.state.calls[S.state.calls.length - 1].statement);
  const started = Date.now();
  const answer = await S.request('POST', '/api/run', { person: 'launcher@example.com', body: { ...runParams('9004'), profile_id: saved.data.profile.profile_id } });
  const held = Date.now() - started;
  assert.equal(answer.status, 200, answer.text);
  assert.ok(held < 2500, `the launch answer was held ${held} ms`);
});

test('B-05: the run read carries started_by, the person the launch record names (must-fail)', async () => {
  S.reset({ notebookPresent: true, runStates: { 902: 'RUNNING' } });
  S.state.nextRunId = 902;
  const launched = await S.request('POST', '/api/run', { person: 'launcher@example.com', body: runParams('9002') });
  assert.equal(launched.status, 200, launched.text);
  const read = await S.request('GET', '/api/run/902', { person: 'launcher@example.com' });
  assert.equal(read.status, 200, read.text);
  assert.equal(read.data.started_by, 'launcher@example.com');
});

test('T-DIS-11: a launch record holding the raw proxy user id never shows as "Started by <uuid>"', async () => {
  const uuid = '24987b09-1027-4afe-8aef-1f6c66d07383';
  S.reset({ notebookPresent: true, runStates: { 903: 'RUNNING' } });
  S.state.nextRunId = 903;
  const launched = await S.request('POST', '/api/run', { person: uuid, body: runParams('9003') });
  assert.equal(launched.status, 200, launched.text);
  const read = await S.request('GET', '/api/run/903', { person: uuid });
  assert.equal(read.status, 200, read.text);
  assert.doesNotMatch(String(read.data.started_by || ''), /[0-9a-f]{8}-[0-9a-f]{4}-/);
});

test('REQ-0860: a second press of Start while the first launch is in flight joins it: one run, the same run id for both answers', async () => {
  S.reset({ notebookPresent: true, runStates: { 951: 'PENDING', 952: 'PENDING' } });
  S.state.nextRunId = 951;
  S.state.delayFetch = (u) => (u.pathname === '/api/2.1/jobs/run-now' ? 300 : 0);
  const press = (sid) => S.request('POST', '/api/run', { person: 'launcher@example.com', body: runParams(sid) });
  const [first, second] = await Promise.all([press('9051'), press('9052')]);
  assert.equal(first.status, 200, first.text);
  assert.equal(second.status, 200, second.text);
  assert.equal(String(first.data.run_id), '951');
  assert.equal(String(second.data.run_id), '951', 'the second press is the first run, not a new one');
  assert.equal(S.state.nextRunId, 952, 'exactly one job run was started');
  assert.equal(first.data.session_id, '9051');
  assert.equal(second.data.session_id, '9051', 'the joined press follows the first press session, not the new id its own page made');
});

test('REQ-0860: a press after the first launch has answered starts a new run (must-exclude: no stale join)', async () => {
  S.reset({ notebookPresent: true, runStates: { 961: 'PENDING', 962: 'PENDING' } });
  S.state.nextRunId = 961;
  const press = (sid) => S.request('POST', '/api/run', { person: 'launcher@example.com', body: runParams(sid) });
  const first = await press('9061');
  const second = await press('9062');
  assert.equal(String(first.data.run_id), '961');
  assert.equal(String(second.data.run_id), '962');
});
