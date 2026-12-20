// v1.5.3-rc.2 (REQ-164): a schema-scope launch whose tables the warehouse never lists must end with a reason, not a spinner.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => { S.stopServer(); delete process.env.INSPIRE_LAUNCH_CHECK_MS; delete process.env.INSPIRE_PICKER_BUDGET_MS; delete process.env.INSPIRE_GRANT_WAIT_MS; });

const PERSON = 'launcher@example.com';
const SCHEMA = 'inspire_kinds_rc7._inspire';
const TABLES = Array.from({ length: 16 }, (_, i) => `t${i}`);
const schemaLaunch = (sessionId = '9101') => ({ params: { '00_business_name': 'Acme', '02_inspire_database': S.APP_DB, '14_session_id': sessionId,
  '15_operation': 'Discover Use Cases', '01_uc_metadata': SCHEMA } });
const stalledListing = (u) => u.pathname === '/api/2.1/unity-catalog/tables';
// The request must answer within `ms`, or the test fails the way the user saw it: a spinner that never stops.
const within = (promise, ms = 8000) => Promise.race([promise, new Promise((_, reject) => setTimeout(() => reject(new Error(`no answer within ${ms} ms`)), ms))]);
const jobsStarted = () => S.state.calls.filter((c) => c.path === '/api/2.1/jobs/create' || c.path === '/api/2.1/jobs/run-now');

test('a schema-scope launch whose table listing never answers ends with the reason, starts no job and records no session', async () => {
  S.reset({ notebookPresent: true, ucSchemas: { inspire_kinds_rc7: ['_inspire'] }, ucTables: { [SCHEMA]: TABLES }, holdFetch: stalledListing });
  process.env.INSPIRE_LAUNCH_CHECK_MS = '300';
  const got = await within(S.request('POST', '/api/run', { person: PERSON, body: schemaLaunch() }));
  assert.equal(got.status, 504, got.text.slice(0, 300));
  assert.match(got.data.error, /did not finish checking what it can read in the tables you picked/);
  assert.match(got.data.error, /nothing was started/);
  assert.deepEqual(jobsStarted(), [], 'no job is created or run, so a retry is safe');
  assert.equal(S.state.launches.length, 0, 'no session or launch record is written');
});

test('the check the Launch button runs stalls the same way and names the reason, not a silent wait', async () => {
  S.reset({ notebookPresent: true, ucSchemas: { inspire_kinds_rc7: ['_inspire'] }, ucTables: { [SCHEMA]: TABLES }, holdFetch: stalledListing });
  process.env.INSPIRE_LAUNCH_CHECK_MS = '300';
  const got = await within(S.request('POST', '/api/run/check', { person: PERSON, body: { params: schemaLaunch().params } }));
  assert.equal(got.status, 504, got.text.slice(0, 300));
  assert.match(got.data.error, /did not finish checking/);
});

test('a backend refusal on a schema launch shows the workspace reason verbatim (backend error shows its reason)', async () => {
  S.reset({ notebookPresent: true, ucSchemas: { inspire_kinds_rc7: ['_inspire'] }, ucTables: { [SCHEMA]: TABLES },
    createFailure: 'Cluster configuration is invalid for this workspace' });
  const got = await within(S.request('POST', '/api/run', { person: PERSON, body: schemaLaunch('9102') }));
  assert.equal(got.status, 400, got.text.slice(0, 300));
  assert.match(got.data.error, /Cluster configuration is invalid for this workspace/);
});

// c28 slowapi: the Databricks Apps proxy cuts a request at about 60 s ("upstream request timeout"), so a picker or defaults read that stalls
// answers inside its own budget with a labelled partial result, never a timeout the person sees.
const stalledGrants = (u) => /effective-permissions/.test(u.pathname);
test('the catalog list answers inside its budget with a labelled partial result when the grant reads stall (RC11K3-K01-01)', async () => {
  S.reset({ holdFetch: stalledGrants });
  process.env.INSPIRE_PICKER_BUDGET_MS = '400';
  const got = await within(S.request('GET', '/api/catalogs?warehouse_id=wh1', { person: PERSON }), 5000);
  assert.equal(got.status, 200, got.text.slice(0, 300));
  assert.equal(got.data.partial, true, got.text.slice(0, 300));
  assert.match(got.data.partial_note, /time budget/);
  assert.ok(got.data.catalogs.length > 0, 'the catalogs read so far are still listed');
});

// The grant reads end at their own wait (INSPIRE_GRANT_WAIT_MS), well before the picker budget: the list is still labelled partial.
test('the catalog list is labelled partial when the grant reads end at the grant wait, before the budget (RC11K3-K01-01)', async () => {
  S.reset({ holdFetch: stalledGrants });
  process.env.INSPIRE_PICKER_BUDGET_MS = '6000';
  process.env.INSPIRE_GRANT_WAIT_MS = '300';
  const got = await within(S.request('GET', '/api/catalogs?warehouse_id=wh1', { person: PERSON }), 5000);
  delete process.env.INSPIRE_GRANT_WAIT_MS;
  assert.equal(got.status, 200, got.text.slice(0, 300));
  assert.equal(got.data.partial, true, got.text.slice(0, 300));
  assert.match(got.data.partial_note, /time budget/);
  assert.ok(got.data.catalogs.length > 0, 'the catalogs read so far are still listed');
});

test('the schema list answers inside its budget with a labelled partial result when the grant reads stall', async () => {
  S.reset({ holdFetch: stalledGrants, ucSchemas: { inspire_kinds_rc7: ['a', 'b'] } });
  process.env.INSPIRE_PICKER_BUDGET_MS = '400';
  const got = await within(S.request('GET', '/api/catalogs/inspire_kinds_rc7/schemas', { person: PERSON }), 5000);
  assert.equal(got.status, 200, got.text.slice(0, 300));
  assert.equal(got.data.partial, true, got.text.slice(0, 300));
  assert.equal(got.data.schemas.length, 2);
});

test('/api/defaults answers inside its budget when the App manager read stalls, and says the manager answer is pending', async () => {
  S.reset({ holdFetch: (u) => /\/api\/2\.0\/permissions\/apps\//.test(u.pathname) });
  process.env.INSPIRE_PICKER_BUDGET_MS = '400';
  const got = await within(S.request('GET', '/api/defaults', { person: 'stalled-manager@example.com' }), 5000);
  assert.equal(got.status, 200, got.text.slice(0, 300));
  assert.equal(got.data.managerPending, true);
  assert.ok(!Object.hasOwn(got.data, 'installerDataCatalogs'));
});

// REQ-0843 / REQ-0844: expanding a schema on a cold warehouse. SHOW SCHEMAS never ends; the answer still comes within ONE picker budget
// (not the SHOW SCHEMAS wait plus the state probe's), and the statement the picker stopped waiting for is cancelled on the warehouse.
test('expanding a schema on a cold warehouse answers within one budget and cancels the SHOW SCHEMAS it stopped waiting for', async () => {
  S.reset({ holdFetch: stalledGrants, ucSchemas: { inspire_kinds_rc7: ['a', 'b'] },
    respond: (u, method) => {
      if (u.pathname === '/api/2.0/sql/statements' && method === 'POST') return { data: { statement_id: 'cold1', status: { state: 'RUNNING' } } };
      if (u.pathname === '/api/2.0/sql/statements/cold1' && method === 'GET') return { data: { statement_id: 'cold1', status: { state: 'RUNNING' } } };
      if (u.pathname === '/api/2.0/sql/statements/cold1/cancel') return { data: {} };
      return null;
    } });
  process.env.INSPIRE_PICKER_BUDGET_MS = '1000';
  const got = await within(S.request('GET', '/api/catalogs/inspire_kinds_rc7/schemas?warehouse_id=wh1', { person: PERSON }), 8000);
  const took = Date.now() - S.state.calls.find((c) => /^SHOW SCHEMAS/.test(c.statement)).at; // from the SHOW SCHEMAS submit, not the server start
  assert.equal(got.status, 200, got.text.slice(0, 300));
  assert.ok(took < 1700, `one budget (1000 ms) covers SHOW SCHEMAS and the probe together, took ${took} ms`);
  const cancelled = () => S.state.calls.some((c) => c.method === 'POST' && c.path === '/api/2.0/sql/statements/cold1/cancel');
  for (let i = 0; i < 80 && !cancelled(); i += 1) await new Promise((r) => setTimeout(r, 100));
  assert.ok(cancelled(), 'the SHOW SCHEMAS still running when the budget ended is cancelled');
});
