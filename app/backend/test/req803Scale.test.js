// REQ-803: a synthetic 5,000-table estate (100 schemas x 50 tables, with the first 20 schemas the person's 20 domains) goes through the
// run check and 20 launches one after another. Every answer comes back inside a time budget and the workspace calls stay bounded per launch.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const PERSON = 'launcher@example.com';
const CATALOG = 'inspire_kinds_rc7';
const SCHEMAS = Array.from({ length: 100 }, (_, i) => `s${String(i).padStart(3, '0')}`);
const TABLES = Array.from({ length: 50 }, (_, i) => `t${String(i).padStart(2, '0')}`);
const launchBody = (n, scope) => ({ params: { '00_business_name': 'Acme', '02_inspire_database': S.APP_DB, '14_session_id': String(9800 + n), '15_operation': 'Discover Use Cases', '01_uc_metadata': scope } });
const world = () => S.reset({ notebookPresent: true, runStates: {}, ucSchemas: { [CATALOG]: SCHEMAS }, ucTables: Object.fromEntries(SCHEMAS.map((s) => [`${CATALOG}.${s}`, TABLES])) });
const tableListings = () => S.state.calls.filter((c) => c.path === '/api/2.1/unity-catalog/tables').length;
const callsTo = (re) => S.state.calls.filter((c) => re.test(c.path)).length;
const jobsStarted = () => S.state.calls.filter((c) => c.path === '/api/2.1/jobs/run-now').length;

test('REQ-803: the run check on a whole 5,000-table catalog answers in budget with one listing per schema, not one per table', async () => {
  world();
  const t0 = Date.now();
  const got = await S.request('POST', '/api/run/check', { person: PERSON, body: { params: launchBody(0, CATALOG).params } });
  assert.equal(got.status, 200, got.text.slice(0, 300));
  assert.ok(Date.now() - t0 < 15000, `the check took ${Date.now() - t0} ms`);
  assert.ok(tableListings() <= SCHEMAS.length * 2, `table listings: ${tableListings()} for ${SCHEMAS.length} schemas`);
  const tables = SCHEMAS.length * TABLES.length;
  assert.ok(callsTo(/\/policies\/table\//) <= tables, `policy reads: ${callsTo(/\/policies\/table\//)} for ${tables} tables (at most one each)`);
  const statements = callsTo(/\/sql\/statements/);
  assert.ok(statements <= (tables / 50) * 2 + 20, `warehouse statements: ${statements} for ${tables} tables (chunked, not one per table)`);
});

test('REQ-803: 20 domain runs (50 tables each) launch one after the other; each launch is bounded in time and in workspace calls', async () => {
  world();
  let previous = S.state.calls.length;
  let worst = 0; let most = 0;
  for (let n = 1; n <= 20; n += 1) {
    S.state.nextRunId = 1000 + n;
    const t0 = Date.now();
    const got = await S.request('POST', '/api/run', { person: PERSON, body: launchBody(n, `${CATALOG}.${SCHEMAS[n - 1]}`) });
    assert.equal(got.status, 200, `run ${n}: ${got.text.slice(0, 300)}`);
    worst = Math.max(worst, Date.now() - t0);
    most = Math.max(most, S.state.calls.length - previous); previous = S.state.calls.length;
  }
  assert.equal(jobsStarted(), 20);
  assert.equal(S.state.launches.length, 20, 'every run is recorded');
  assert.ok(worst < 8000, `slowest launch ${worst} ms`);
  assert.ok(most <= 160, `most workspace calls in one launch: ${most}`);
});
