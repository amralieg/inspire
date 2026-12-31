const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');
const I = require('../lib/inspireImplement');
const { emptyScopeWarning, readinessScope } = require('../../frontend/src/lib/implementWizard.js');

const OWNER = ['owner', 'example.com'].join('@');
const PERSON_TOKEN = 'person-token';
const APP_TOKEN = 'app-token';
// REQ-418: a new App needs the App's own principal (not the person) to manage the warehouse; the fixture grants that to the App.
const APP_MANAGES = { access_control_list: [{ service_principal_name: 'app-sp-id', all_permissions: [{ permission_level: 'CAN_MANAGE' }] }] };
const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01';
const OUT = 'result_table=main.inspire.churn_out';
const DB = { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42' };
const USE_CASE = { id: 'N01-U01', use_case: 'Predict churn', primary_table: 'main.s.orders', tables_involved: 'main.s.orders', genie_instruction: '' };
const SPEC = { use_case_id: 'N01-U01', use_case_name: 'Predict churn', config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' }, outputs: { dashboard: true, app: false } };
const NOT_MINE_SCHEMA = [
  { level: 'catalog', privilege: 'OWNER', principal: 'admins', mine: 'false', me: 'amr@x' },
  { level: 'catalog', privilege: 'USE_CATALOG', principal: 'account users', mine: 'true', me: 'amr@x' },
  { level: 'schema', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: 'amr@x' },
];
const CANNOT_SHARE = [...NOT_MINE_SCHEMA,
  { level: 'schema', privilege: 'USE_SCHEMA', principal: 'analysts', mine: 'true', me: 'amr@x' },
  { level: 'table', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: 'amr@x' },
  { level: 'table', privilege: 'MODIFY', principal: 'analysts', mine: 'true', me: 'amr@x' },
  { level: 'table', privilege: 'SELECT', principal: 'analysts', mine: 'true', me: 'amr@x' }];
const KEY_COLUMNS = ['use_case_id', 'run_id', 'as_of_date', 'score'].map((column_name) => ({ column_name }));

async function withApp(overrides, run) {
  const made = makeApp({ useCase: USE_CASE, forwardedToken: PERSON_TOKEN, forwardedEmail: OWNER, ...overrides });
  const srv = await listen(made.app);
  try {
    await run(srv.url, made);
  } finally {
    await srv.close();
  }
}

async function call(base, url, { method = 'GET', body } = {}) {
  const resp = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  return { status: resp.status, data: await resp.json() };
}

const preflight = (url, extra = '') => call(url, `/api/inspire/implement/preflight?${Q}&${OUT}${extra}`);
const submit = (url, spec = SPEC) => call(url, '/api/inspire/implement/submit', { method: 'POST', body: { ...DB, spec } });
const plan = (url, spec = SPEC) => call(url, '/api/inspire/implement/plan', { method: 'POST', body: { ...DB, spec } });
const insertedSpec = (made) => JSON.parse(made.sqlCalls.find((c) => /^INSERT/.test(String(c.sql)) && String(c.sql).includes('__inspire_implement'))
  .parameters.find((p) => p.name === 'spec').value);

test('an access check the warehouse could not finish lets Build go on with a warning, and a denied warehouse still blocks (must-exclude)', async () => {
  await withApp({ accessError: 'Statement timed out after 50 seconds' }, async (url) => {
    const got = await preflight(url, '&app_name=churn-desk');
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.equal(got.data.ok, true, JSON.stringify(got.data.checks));
    assert.match(got.data.checks.warehouse.detail, /could not run a statement for you: Statement timed out/);
    assert.equal(got.data.checks.warehouse.warn, 'Build still runs, and the build checks this again.');
    for (const name of ['output', 'app_access']) assert.equal(got.data.checks[name].ok, true, name);
  });
  await withApp({ accessError: 'PERMISSION_DENIED: You do not have CAN_USE on warehouse wh1' }, async (url) => {
    const got = await preflight(url, '&app_name=churn-desk');
    assert.equal(got.data.ok, false);
    assert.deepEqual([got.data.checks.warehouse.ok, got.data.checks.output.ok, got.data.checks.app_access.ok], [false, false, false]);
  });
});

test('Build never blocks on a guessed Apps limit: an unanswered list, a long list and a workspace with Apps all go on, and only a workspace without Apps says no (must-exclude)', async () => {
  const room = I.appsRoomCheck(true);
  await withApp({ warehousePermissions: APP_MANAGES, responses: { 'GET /api/2.0/apps': [{ message: 'upstream unavailable' }, 503] } }, async (url) => {
    const got = await preflight(url, '&app_name=churn-desk');
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.equal(got.data.ok, true, JSON.stringify(got.data.checks));
    assert.deepEqual(got.data.checks.apps, room);
    assert.equal(got.data.features.apps, true);
    assert.equal(got.data.features.apps_unchecked, undefined);
  });
  await withApp({ appsOk: false }, async (url) => {
    const got = await preflight(url, '&app_name=churn-desk');
    assert.deepEqual([got.data.ok, got.data.checks.apps.ok], [false, false], 'a workspace without Apps still says no');
  });
  const many = { apps: Array.from({ length: 163 }, (_, i) => ({ name: `app-${i}` })) };
  await withApp({ appsList: many, warehousePermissions: APP_MANAGES }, async (url) => {
    const got = await preflight(url, '&app_name=churn-desk');
    assert.deepEqual([got.data.ok, got.data.checks.apps], [true, room], '163 Apps is not a full workspace');
    assert.doesNotMatch(JSON.stringify(got.data.checks), /of its \d+ Apps/);
  });
});

test('a share the person cannot make never blocks the build: the version builds without it and says so', async () => {
  const shared = { ...SPEC, sharing: { principals: [{ type: 'group', name: 'analysts' }] } };
  await withApp({ access: CANNOT_SHARE, columns: KEY_COLUMNS }, async (url, made) => {
    const got = await submit(url, shared);
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.equal(made.jobs.length, 1);
    assert.equal(got.data.warnings.length, 1);
    assert.equal(got.data.warnings[0], 'Built without sharing: go/inspire cannot share main.inspire.churn_out: '
      + 'it needs to own it, its schema or its catalog, or hold MANAGE on one of them. Share main.inspire.churn_out once it can.');
    assert.deepEqual(insertedSpec(made).sharing.principals, [], 'the build job skips the sharing');
  });
  // REQ-418: the App builds whoever signs in, so the share warning names the App's identity for a signed-in person too (must-exclude: never "you").
  await withApp({ access: CANNOT_SHARE, columns: KEY_COLUMNS, forwardedToken: 'tok' }, async (url, made) => {
    const got = await submit(url, shared);
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.match(got.data.warnings[0], /^Built without sharing: go\/inspire cannot share main\.inspire\.churn_out/);
    assert.doesNotMatch(got.data.warnings[0], /\byou\b/, 'a build that runs as the App never tells the person "you"');
    assert.equal(made.jobs.length, 1);
  });
  await withApp({ access: CANNOT_SHARE, columns: KEY_COLUMNS }, async (url, made) => {
    const got = await submit(url, SPEC);
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.deepEqual(got.data.warnings, [], 'nothing to share, nothing to say');
    assert.equal(made.jobs.length, 1);
  });
  await withApp({ access: NOT_MINE_SCHEMA }, async (url, made) => {
    const got = await submit(url, shared);
    assert.equal(got.status, 403, 'a result table the person cannot write still blocks');
    assert.equal(made.jobs.length, 0);
  });
});

// REQ-1015: an App installed after the result table was made holds no write on it (the table belongs to an earlier App's principal). The submit used to
// refuse with a 403 inside the launch, so no version row and no run came of it; now the person's own sign-in grants the App the write once and the build starts.
const OTHERS_TABLE = [
  { level: 'catalog', privilege: 'OWNER', principal: 'admins', mine: 'false', me: 'app-sp' },
  { level: 'catalog', privilege: 'USE_CATALOG', principal: 'app-sp', mine: 'true', me: 'app-sp' },
  { level: 'schema', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: 'app-sp' },
  { level: 'schema', privilege: 'USE_SCHEMA', principal: 'app-sp', mine: 'true', me: 'app-sp' },
  { level: 'table', privilege: 'OWNER', principal: 'earlier-app-sp', mine: 'false', me: 'app-sp' },
  { level: 'table', privilege: 'SELECT', principal: 'app-sp', mine: 'true', me: 'app-sp' }];
const WRITE_ROWS = [...OTHERS_TABLE,
  { level: 'schema', privilege: 'MODIFY', principal: 'app-sp', mine: 'true', me: 'app-sp' },
  { level: 'schema', privilege: 'CREATE_TABLE', principal: 'app-sp', mine: 'true', me: 'app-sp' }];

test('a submit whose result table the App cannot write is granted by the person once and builds; a refused grant is the refusal, word for word (must-fail before)', async () => {
  let granted = false;
  const grants = [];
  const statements = {
    'GRANT ': (sql) => { grants.push(sql); granted = true; return { rows: [] }; },
    '.catalogs': () => ({ rows: granted ? WRITE_ROWS : OTHERS_TABLE }),
  };
  await withApp({ statements, columns: KEY_COLUMNS }, async (url, made) => {
    const got = await submit(url);
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.equal(made.jobs.length, 1, 'the run starts');
    assert.ok(made.sqlCalls.some((c) => /^INSERT/.test(String(c.sql)) && String(c.sql).includes('__inspire_implement')), 'the version row is queued');
    assert.equal(grants.length, 1);
    assert.match(grants[0], /^GRANT USE SCHEMA, CREATE TABLE, CREATE MODEL, SELECT, MODIFY ON SCHEMA `main`\.`inspire` TO `/);
    const grantCall = made.sqlCalls.find((c) => /^GRANT /.test(String(c.sql)));
    assert.equal(grantCall.token, PERSON_TOKEN, 'the grant is the person\u2019s own, never the App\u2019s');
  });
  // must-fail: a grant the person's sign-in is refused is said as it was, and nothing is queued
  await withApp({ statements: { 'GRANT ': () => { throw new Error('PERMISSION_DENIED: user cannot grant'); }, '.catalogs': () => ({ rows: OTHERS_TABLE }) }, columns: KEY_COLUMNS }, async (url, made) => {
    const got = await submit(url);
    assert.equal(got.status, 403, JSON.stringify(got.data));
    assert.match(got.data.error, /Your sign-in could not grant it: GRANT .*PERMISSION_DENIED: user cannot grant/);
    assert.equal(made.jobs.length, 0);
  });
});

test('the server counts the rows before a plan or a build, warns when there are none or it could not count, and never blocks on it', async () => {
  const scope = readinessScope({ ...SPEC, data: {} }, USE_CASE);
  assert.equal(scope.table, 'main.s.orders');
  // REQ-418: the readiness counts are reads, so they carry the App's token, never the person's.
  await withApp({ readinessRows: [{ row_count: '0' }], dbToken: APP_TOKEN }, async (url, made) => {
    const planned = await plan(url);
    assert.equal(planned.status, 200, JSON.stringify(planned.data));
    assert.deepEqual(planned.data.warnings, [emptyScopeWarning(scope, ['main.s.orders'])]);
    assert.match(planned.data.warnings[0], /the only table you picked, is empty, so no use case can be grounded in rows/);
    const got = await submit(url);
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.deepEqual(got.data.warnings, [emptyScopeWarning(scope, ['main.s.orders'])]);
    assert.equal(made.jobs.length, 1, 'an empty table warns, it does not stop the build');
    const counts = made.sqlCalls.filter((c) => /^SELECT COUNT\(\*\) AS row_count/.test(String(c.sql)));
    assert.ok(counts.length >= 2 && counts.every((c) => c.token === APP_TOKEN), 'counted with the App\u2019s token, never the person\u2019s');
  });
  const twoTables = { ...USE_CASE, tables_involved: 'main.s.orders, main.s.returns' };
  await withApp({ useCase: twoTables, readinessRows: [{ row_count: '0' }] }, async (url) => {
    const got = await plan(url);
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.deepEqual(got.data.warnings, ['Warning: every table you picked is empty (main.s.orders, main.s.returns), so no use case can be grounded in rows. You can go on.'],
      'the server says what the wizard says when every table is empty');
  });
  await withApp({ useCase: twoTables, readinessByTable: { 'main.s.orders': '0', 'main.s.returns': '40' } }, async (url) => {
    const got = await plan(url);
    assert.deepEqual(got.data.warnings, [emptyScopeWarning(scope)], 'one empty table among tables with rows keeps the first-run wording (must-exclude)');
    assert.match(got.data.warnings[0], /the First run may write no rows/);
  });
  await withApp({ useCase: twoTables, readinessRows: [{ row_count: '0' }], sqlErrors: { 'row_count FROM `main`.`s`.`returns`': 'warehouse stopped' } }, async (url) => {
    const got = await plan(url);
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.deepEqual(got.data.warnings, [emptyScopeWarning(scope)], 'a table go/inspire could not count is not called empty (must-exclude)');
  });
  await withApp({ readinessRows: [{ row_count: '1200' }] }, async (url) => {
    const got = await submit(url);
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.deepEqual(got.data.warnings, [], 'rows present, nothing to say');
  });
  await withApp({ sqlErrors: { 'SELECT COUNT(*) AS row_count': 'warehouse stopped' } }, async (url, made) => {
    const got = await submit(url);
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.deepEqual(got.data.warnings, ['go/inspire could not count the rows in main.s.orders. The build checks the data itself.']);
    assert.equal(made.jobs.length, 1);
  });
});

test('the server builds without an ask go/inspire does not build, names it, and keeps the built version live when no choice came', async () => {
  const vibes = 'delete source rows from main.s.orders\nAdd a region filter';
  await withApp({ columns: KEY_COLUMNS }, async (url, made) => {
    const got = await submit(url, { ...SPEC, vibes });
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.equal(made.jobs.length, 1);
    assert.equal(insertedSpec(made).vibes, 'Add a region filter');
    assert.match(got.data.warnings[0], /^go\/inspire builds without this ask: “delete source rows from main\.s\.orders”/);
  });
  await withApp({ columns: KEY_COLUMNS }, async (url, made) => {
    const got = await submit(url, { ...SPEC, vibes: 'delete source rows from main.s.orders' });
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.equal(String(insertedSpec(made).vibes ?? ''), '', 'an ask alone is taken out and the version still builds');
    assert.equal(insertedSpec(made).vibe_previous, undefined);
  });
  const history = [{ use_case_id: SPEC.use_case_id, spec_version: 1, status: 'ready', spec_json: SPEC }];
  await withApp({ columns: KEY_COLUMNS, history }, async (url, made) => {
    const got = await submit(url, { ...SPEC, vibes: 'Add a region filter', based_on_version: 1 });
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.equal(insertedSpec(made).vibe_previous, 'keep');
  });
});

// REQ-1233: a page added to an App another go/inspire principal built deploys only with CAN_MANAGE on that App. The person's sign-in gives the
// App's own principal CAN_MANAGE once at submit, before the version row is queued; a refused grant is the refusal, word for word, and no run starts.
test('a submit that adds its page to another go/inspire App gives the App principal CAN_MANAGE on it with the person\'s sign-in; a refused grant is the refusal (must-fail before)', async () => {
  const HUB = 'sales-hub';
  const HUB_APP = { name: HUB, description: 'go/inspire use case N01-U02 (session 42): Forecast demand', compute_status: { state: 'ACTIVE' }, app_status: { state: 'RUNNING' } };
  const holder = { session_id: '42', use_case_id: 'N01-U02', spec_version: 1, status: 'ready', updated_at: '2026-10-26T00:00:00Z', asset_status: null,
    spec_json: JSON.stringify({ use_case_id: 'N01-U02', use_case_name: 'Forecast demand', outputs: { app: true, app_access: 'sp' } }), dashboard_id: null, genie_space_id: null, app_name: HUB };
  const joined = { ...SPEC, outputs: { dashboard: true, app: true, app_name: HUB, app_access: 'sp', merge: { app: HUB, dashboard: '', genie_space: '' } } };
  const patched = [];
  const responses = (status, data = {}) => ({
    [`GET /api/2.0/apps/${HUB}`]: [HUB_APP],
    [`PATCH /api/2.0/permissions/apps/${HUB}`]: (token) => { patched.push(token); return [data, status]; },
  });
  await withApp({ registry: [holder], responses: responses(200), statements: { '.catalogs': () => ({ rows: WRITE_ROWS }) }, columns: KEY_COLUMNS }, async (url, made) => {
    const got = await submit(url, joined);
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.deepEqual(patched, [PERSON_TOKEN], 'the person’s own sign-in grants it, once');
    const body = JSON.parse(made.fetches.find((f) => f.path === `/api/2.0/permissions/apps/${HUB}`).opts.body);
    assert.deepEqual(body, { access_control_list: [{ service_principal_name: 'app-sp-id', permission_level: 'CAN_MANAGE' }] });
    assert.equal(made.jobs.length, 1, 'the run starts');
  });
  patched.length = 0;
  await withApp({ registry: [holder], responses: responses(403, { error_code: 'PERMISSION_DENIED', message: 'user cannot manage app' }), statements: { '.catalogs': () => ({ rows: WRITE_ROWS }) }, columns: KEY_COLUMNS }, async (url, made) => {
    const got = await submit(url, joined);
    assert.equal(got.status, 403, JSON.stringify(got.data));
    assert.match(got.data.error, /CAN_MANAGE on the App sales-hub.*user cannot manage app/);
    assert.equal(made.jobs.length, 0, 'no run starts');
    assert.ok(!made.sqlCalls.some((c) => /^INSERT/.test(String(c.sql)) && String(c.sql).includes('__inspire_implement')), 'no version row is queued');
  });
});

test('REQ-1330 (relay of REQ-1015): a result table in another schema than the hub is granted on both schemas by the person, then built; without the grant there is no run', async () => {
  let granted = false;
  const grants = [];
  const statements = {
    'GRANT ': (sql) => { grants.push(sql); granted = true; return { rows: [] }; },
    '.catalogs': () => ({ rows: granted ? WRITE_ROWS : OTHERS_TABLE }),
  };
  const other = { ...SPEC, config: { ...SPEC.config, result_table: 'main.other.churn_out' } };
  await withApp({ statements, columns: KEY_COLUMNS }, async (url, made) => {
    const got = await submit(url, other);
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.equal(made.jobs.length, 1, 'the run starts');
    assert.ok(grants.some((g) => /ON SCHEMA `main`\.`inspire` TO/.test(g)), grants.join(' | '));
    assert.ok(grants.some((g) => /ON SCHEMA `main`\.`other` TO/.test(g)), grants.join(' | '));
    assert.ok(made.sqlCalls.filter((c) => /^GRANT /.test(String(c.sql))).every((c) => c.token === PERSON_TOKEN), 'every grant is the person\u2019s own');
  });
  await withApp({ statements: { '.catalogs': () => ({ rows: OTHERS_TABLE }) }, columns: KEY_COLUMNS }, async (url, made) => {
    const got = await submit(url, other);
    assert.equal(got.status, 403, JSON.stringify(got.data));
    assert.equal(made.jobs.length, 0);
  });
});
