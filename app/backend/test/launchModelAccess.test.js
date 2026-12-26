// REQ-405: a launch whose identity cannot query any chat model is stopped before the job exists, with the grant named.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const OWN = '/Shared/inspire-test-app/dbx_inspire_ai_agent';
const body = () => ({ params: { '00_business_name': 'Acme', '02_inspire_database': S.APP_DB, '14_session_id': '7101' }, notebook_path: OWN });

test('a launch the App cannot query any chat model for is refused with Permission Required, and no job is created', async () => {
  S.reset({ notebookPresent: true, modelDenied: true });
  const got = await S.request('POST', '/api/run', { body: body() });
  assert.equal(got.status, 403, got.text);
  assert.ok(Array.isArray(got.data.permissions) && got.data.permissions.length === 1, got.text);
  assert.ok(got.data.permissions[0].steps.some((s) => s.includes('CAN_QUERY')), got.text);
  assert.equal(S.state.createdJob, null, 'no job is created');
});

test('the launch check names the same grant before the Launch button is pressed', async () => {
  S.reset({ notebookPresent: true, modelDenied: true });
  const got = await S.request('POST', '/api/run/check', { body: { params: body().params } });
  assert.equal(got.status, 200, got.text);
  assert.ok(got.data.permissions.some((p) => p.steps.some((s) => s.includes('CAN_QUERY'))), got.text);
});

test('a launch the App can query a chat model for starts with no permission entry', async () => {
  S.reset({ notebookPresent: true, modelDenied: false });
  const got = await S.request('POST', '/api/run', { body: body() });
  assert.equal(got.status, 200, got.text);
  assert.ok(S.state.createdJob, 'the job is created');
});

// REQ-597 (L1-1, L1-3, L1-5): the run-scope capability probes run on Start run, are GET-only, and refuse before any job exists.
const JOBS_TEXT = "The go/inspire App cannot create jobs: an admin turns on Workspace access for it, then Check again.";
const WAREHOUSE_TEXT = 'You cannot use the SQL warehouse go/inspire runs on: ask its manager for Can use.';
const SCHEMA_TEXT = 'The SP cannot write to main.inspire: its owner runs the GRANT.';
const kindOf = (got, kind) => ((got.data && got.data.capabilities) || []).find((c) => c.kind === kind);
const schemaGrant = (...privileges) => ({ status: 200, data: { privilege_assignments: [{ principal: S.APP_SP, privileges: privileges.map((privilege) => ({ privilege })) }] } });

test('L1-1: an App service principal refused on the jobs probe stops the launch with the one sentence, before any job is created', async () => {
  S.reset({ notebookPresent: true, modelDenied: false,
    respond: (u, method, token) => (u.pathname === '/api/2.1/jobs/list' && token === S.APP_TOKEN ? { status: 403, data: { message: 'no job access' } } : null) });
  const check = await S.request('POST', '/api/run/check', { body: { params: body().params } });
  assert.equal(kindOf(check, 'create_job').ok, false, check.text);
  assert.equal(kindOf(check, 'create_job').text, JOBS_TEXT);
  const got = await S.request('POST', '/api/run', { body: body() });
  assert.equal(got.status, 403, got.text);
  assert.ok(got.text.includes(JOBS_TEXT), got.text);
  assert.equal(S.state.createdJob, null, 'no job is created');
  assert.ok(S.state.calls.filter((c) => c.path === '/api/2.1/jobs/list').every((c) => c.method === 'GET'), 'the probe is a GET');
});

test('L1-1: a jobs probe that errors is ok null and never blocks the launch', async () => {
  S.reset({ notebookPresent: true, modelDenied: false, respond: (u) => (u.pathname === '/api/2.1/jobs/list' ? { status: 500, data: {} } : null) });
  const got = await S.request('POST', '/api/run', { body: body() });
  assert.equal(got.status, 200, got.text);
  assert.ok(S.state.createdJob, 'the job is created');
});

test('L1-3: a person missing from the warehouse ACL is told they cannot use it; a person on it is not', async () => {
  const acl = (user) => ({ access_control_list: [{ user_name: user, all_permissions: [{ permission_level: 'CAN_USE' }] }] });
  const answer = (user) => (u) => (u.pathname === `/api/2.0/permissions/sql/warehouses/${S.APP_WAREHOUSE}` ? { status: 200, data: acl(user) } : null);
  S.reset({ notebookPresent: true, modelDenied: false, respond: answer('someone-else@example.com') });
  const got = await S.request('POST', '/api/run/check', { body: { params: body().params } });
  assert.equal(kindOf(got, 'warehouse_use').ok, false, got.text);
  assert.equal(kindOf(got, 'warehouse_use').text, WAREHOUSE_TEXT);
  S.reset({ notebookPresent: true, modelDenied: false, respond: answer('nonowner@example.com') });
  assert.equal(kindOf(await S.request('POST', '/api/run/check', { body: { params: body().params } }), 'warehouse_use').ok, true);
});

test('L1-5: an output schema where the App service principal lacks CREATE TABLE names the schema; a full grant passes; an unreadable one is ok null', async () => {
  const answer = (reply) => (u, method, token) => (u.pathname === '/api/2.1/unity-catalog/effective-permissions/schema/main.inspire' && token === S.APP_TOKEN ? reply : null);
  S.reset({ notebookPresent: true, modelDenied: false, respond: answer(schemaGrant('USE_SCHEMA', 'SELECT', 'MODIFY')) });
  const lacking = await S.request('POST', '/api/run/check', { body: { params: body().params } });
  assert.equal(kindOf(lacking, 'output_schema').ok, false, lacking.text);
  assert.equal(kindOf(lacking, 'output_schema').text, SCHEMA_TEXT);
  S.reset({ notebookPresent: true, modelDenied: false, respond: answer(schemaGrant('USE_SCHEMA', 'SELECT', 'MODIFY', 'CREATE_TABLE')) });
  assert.equal(kindOf(await S.request('POST', '/api/run/check', { body: { params: body().params } }), 'output_schema').ok, true);
  S.reset({ notebookPresent: true, modelDenied: false, respond: answer({ status: 403, data: {} }) });
  assert.equal(kindOf(await S.request('POST', '/api/run/check', { body: { params: body().params } }), 'output_schema').ok, null);
});

// REQ-405: "the person who installed inspire IS NOT the person who got the error". The model check is the App's own identity, never the
// signed-in person's, so one person's grant (or lack of it) cannot decide another person's launch.
test('the model probe runs as the App service principal, never as the signed-in person', async () => {
  S.reset({ notebookPresent: true, modelDenied: false });
  S.state.modelProbeTokens = [];
  const got = await S.request('POST', '/api/run', { body: body(), userToken: true });
  assert.equal(got.status, 200, got.text);
  assert.ok(S.state.modelProbeTokens.length > 0, 'the launch probed a chat model');
  assert.deepEqual([...new Set(S.state.modelProbeTokens)], [S.APP_TOKEN], 'every probe used the App token');
  assert.ok(!S.state.modelProbeTokens.includes(S.PERSON_TOKEN), 'no probe used the person token');
});
