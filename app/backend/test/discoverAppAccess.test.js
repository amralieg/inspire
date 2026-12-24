const test = require('node:test');
const assert = require('node:assert/strict');
const { fakeWorkspace, startInspire } = require('./support/serverProcess');

const SP_TOKEN = 'sp-token';
const PERSON = 'person-token';
const PERSON_EMAIL = ['pat.lee', 'example.com'].join('@');
const APP_ENV = { NODE_ENV: 'production', DATABRICKS_CLIENT_ID: 'inspire-client', DATABRICKS_CLIENT_SECRET: 'inspire-secret', INSPIRE_WAREHOUSE_ID: 'wh' };
const signedIn = { 'x-forwarded-access-token': PERSON, 'x-forwarded-email': PERSON_EMAIL };
const DENIED = (name) => [400, { status: { state: 'FAILED', error: { message: `[INSUFFICIENT_PERMISSIONS] User does not have SELECT on Table '${name}'.` } } }];
const rows = (list) => {
  const keys = Object.keys(list[0] || { x: 1 });
  return [200, { status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: keys.map((name) => ({ name })) } },
    result: { data_array: list.map((r) => keys.map((k) => r[k])) } }];
};
const OWNS = [
  { level: 'catalog', privilege: 'OWNER', principal: PERSON_EMAIL, mine: 'true', me: PERSON_EMAIL },
  { level: 'catalog', privilege: 'USE_CATALOG', principal: 'account users', mine: 'true', me: PERSON_EMAIL },
  { level: 'schema', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: PERSON_EMAIL },
  { level: 'table', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: PERSON_EMAIL },
];
const READS = [
  { level: 'catalog', privilege: 'OWNER', principal: 'admins', mine: 'false', me: PERSON_EMAIL },
  { level: 'catalog', privilege: 'USE_CATALOG', principal: 'account users', mine: 'true', me: PERSON_EMAIL },
  { level: 'schema', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: PERSON_EMAIL },
  { level: 'table', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: PERSON_EMAIL },
  { level: 'table', privilege: 'SELECT', principal: PERSON_EMAIL, mine: 'true', me: PERSON_EMAIL },
];

function workspaceFor(personRows, live) {
  return (call) => {
    const url = new URL(`http://x${call.path}`);
    const sql = String((call.body && call.body.statement) || '');
    if (call.path === '/oidc/v1/token') return [200, { access_token: SP_TOKEN, expires_in: 3600 }];
    // ABAC policy read as the App (REQ-418, the identity the job runs as): `refused` is the live 403 of a principal without READ METADATA (the exact text Unity Catalog returns).
    if (/^\/api\/2\.1\/unity-catalog\/policies\/table\//.test(url.pathname) && live.policy === 'refused') {
      if (call.token !== SP_TOKEN) return null;
      if (live.readMetadata) return [200, {}];
      const table = decodeURIComponent(url.pathname.split('/').pop());
      return [403, { error_code: 'PERMISSION_DENIED', message: `Principal 'sp-app-id' does not have READ METADATA on Table '${table}'.` }];
    }
    if (url.pathname.startsWith('/api/2.0/preview/scim/v2/Me')) {
      return [200, call.token === SP_TOKEN ? { userName: 'sp-app-id', applicationId: 'sp-app-id', displayName: 'inspire-app' } : { userName: PERSON_EMAIL }];
    }
    if (/^\/api\/2\.1\/unity-catalog\/tables\//.test(url.pathname)) return [200, { full_name: decodeURIComponent(url.pathname.split('/').pop()) }];
    if (url.pathname === '/api/2.0/sql/statements') {
      if (/LIMIT 0/.test(sql)) return call.token === PERSON && live.denied ? DENIED('main.s.orders') : rows([]);
      if (/^GRANT /.test(sql)) {
        live.grants.push([sql, call.token]);
        if (call.token === PERSON && sql.includes('`sp-app-id`')) live.appReads = true;
        if (call.token === PERSON && /^GRANT READ METADATA ON (CATALOG|SCHEMA|TABLE) .* TO `sp-app-id`$/.test(sql)) live.readMetadata = true;
        return rows([]);
      }
      if (/information_schema/.test(sql)) return rows(call.token === PERSON ? personRows : []);
    }
    if (url.pathname === '/api/2.0/workspace/get-status' && url.searchParams.get('path') === '/Shared/inspire/dbx_inspire_ai_agent') {
      return [200, { object_type: 'NOTEBOOK', path: url.searchParams.get('path') }];
    }
    // A whole-catalog pick lists its schemas and tables (the picked catalog main holds schema s with table orders).
    if (url.pathname === '/api/2.1/unity-catalog/schemas') return [200, { schemas: [{ name: 's', catalog_name: 'main' }] }];
    if (url.pathname === '/api/2.1/unity-catalog/tables') return [200, { tables: [{ name: 'orders', schema_name: 's', catalog_name: 'main', table_type: 'MANAGED' }] }];
    if (url.pathname === '/api/2.1/jobs/create') return [200, { job_id: 7 }];
    if (url.pathname === '/api/2.1/jobs/run-now') return [200, { run_id: 99 }];
    return null;
  };
}

async function launchWith(personRows, scope = 'main.s.orders', { policy = '', denied = false, readMetadata = false } = {}) {
  const live = { appReads: false, denied, grants: [], policy, readMetadata };
  const workspace = await fakeWorkspace(workspaceFor(personRows, live));
  let inspire = null;
  try {
    inspire = await startInspire({ DATABRICKS_HOST: workspace.url, NOTEBOOK_PATH: '/Shared/inspire/dbx_inspire_ai_agent', ...APP_ENV });
    const resp = await fetch(`${inspire.url}/api/run`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...signedIn },
      body: JSON.stringify({ params: { '00_business_name': 'Acme', '02_inspire_database': 'main._inspire', '01_uc_metadata': scope } }) });
    return { status: resp.status, data: await resp.json(), live, calls: workspace.calls };
  } finally {
    if (inspire) await inspire.stop();
    await workspace.close();
  }
}

const PERSON_GRANT = 'GRANT SELECT ON TABLE `main`.`s`.`orders` TO `pat.lee@example.com`';
const policyReadsAsApp = (got) => {
  const reads = got.calls.filter((c) => /^\/api\/2\.1\/unity-catalog\/policies\//.test(c.path));
  return reads.length > 0 && reads.every((c) => c.token === SP_TOKEN);
};
const runCreated = (got) => got.calls.some((c) => c.path === '/api/2.1/jobs/run-now');
// REQ-593 (L7h): the read probe carries the person's bearer, never the App's.
const probeRanAsPerson = (got) => got.calls.some((c) => c.token === PERSON && /LIMIT 0/.test(String(c.body && c.body.statement)))
  && !got.calls.some((c) => c.token === SP_TOKEN && /LIMIT 0/.test(String(c.body && c.body.statement)));

test('SEC-01 (W1): Discover checks the picked tables as the person; a table the person cannot read is Request Access for the person and never a grant, even when the person can grant', async () => {
  const got = await launchWith(OWNS, 'main.s.orders', { denied: true });
  assert.equal(got.status, 403, JSON.stringify(got.data));
  assert.equal(got.data.request, 'person');
  assert.deepEqual(got.data.unreadable, ['main.s.orders']);
  assert.deepEqual(got.live.grants, [], 'no silent person grant runs');
  const permissions = got.data.permissions || [];
  assert.equal(permissions.length, 1, JSON.stringify(got.data));
  assert.equal(permissions[0].principal, PERSON_EMAIL);
  assert.ok(permissions[0].statements.includes(PERSON_GRANT), JSON.stringify(permissions[0]));
  assert.equal(permissions[0].statements.filter((sql) => sql.includes('sp-app-id')).length, 0, 'no grant to the App is offered');
  assert.ok(probeRanAsPerson(got), 'the read probe runs as the person');
});

test('Discover refuses with a Request Access for the person, grants nothing and starts no run when the person cannot read and cannot grant', async () => {
  const got = await launchWith(READS, 'main.s.orders', { denied: true });
  assert.equal(got.status, 403, JSON.stringify(got.data));
  assert.deepEqual(got.live.grants, []);
  assert.equal(got.data.run_id, undefined);
  assert.equal(runCreated(got), false, 'no run starts');
  assert.equal(got.data.request, 'person');
  const permissions = got.data.permissions || [];
  assert.equal(permissions.length, 1, JSON.stringify(got.data));
  assert.ok(permissions[0].statements.some((sql) => /^GRANT .* TO `pat\.lee@example\.com`$/.test(sql)), JSON.stringify(permissions[0]));
  assert.match(permissions[0].why, /Discover starts only while you can read .*you can no longer read it/);
  assert.equal(permissions[0].principal, PERSON_EMAIL);
  assert.ok(probeRanAsPerson(got), 'the read probe runs as the person');
});

// SEC-01 (W3): a whole-catalog pick no longer widens the read to the catalog; the dialog stays table level.
test('SEC-01 (W3): Discover of a whole-catalog pick asks the person for table-level reads, never a SELECT on the catalog or a schema', async () => {
  const got = await launchWith(READS, 'main', { denied: true });
  assert.equal(got.status, 403, JSON.stringify(got.data));
  assert.equal(got.data.request, 'person');
  const permissions = got.data.permissions || [];
  assert.equal(permissions.length, 1, JSON.stringify(got.data));
  const statements = permissions[0].statements;
  assert.ok(statements.includes(PERSON_GRANT), JSON.stringify(statements));
  assert.equal(statements.filter((sql) => /^GRANT (SELECT|READ METADATA) ON (CATALOG|SCHEMA) /.test(sql)).length, 0, `no catalog or schema read: ${JSON.stringify(statements)}`);
  assert.ok(probeRanAsPerson(got), 'the read probe runs as the person');
});

// A live case: the App reads the table through its catalog grants, and its ABAC policy read is refused for
// READ METADATA. BROWSE on the catalog is the only other grant it holds. The dialog must name READ METADATA, at schema level.
const LIVE_APP_HOLDS = [
  { level: 'catalog', privilege: 'USE_CATALOG', principal: 'sp-app-id', mine: 'false', me: PERSON_EMAIL },
  { level: 'schema', privilege: 'USE_SCHEMA', principal: 'sp-app-id', mine: 'false', me: PERSON_EMAIL },
  { level: 'catalog', privilege: 'SELECT', principal: 'sp-app-id', mine: 'false', me: PERSON_EMAIL },
  { level: 'catalog', privilege: 'BROWSE', principal: 'sp-app-id', mine: 'false', me: PERSON_EMAIL },
];

test('RC5-597-05: SELECT works but the ABAC policy read, made with the App bearer the job runs as, is refused: Permission Required names the App, asks it for READ METADATA at table level and never says as you (must fail before the fix)', async () => {
  const got = await launchWith([...READS, ...LIVE_APP_HOLDS], 'main.s.orders', { policy: 'refused' });
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.deepEqual(got.live.grants, [], 'the person cannot grant here, so nothing runs with the sign-in');
  const permissions = got.data.permissions || [];
  assert.equal(permissions.length, 1, JSON.stringify(got.data));
  assert.deepEqual(permissions[0].statements, ['GRANT READ METADATA ON TABLE `main`.`s`.`orders` TO `sp-app-id`'], JSON.stringify(permissions[0]));
  assert.equal(permissions[0].principal, 'inspire-app');
  assert.doesNotMatch(permissions[0].why + JSON.stringify(got.data.warnings || []), /as you\b/);
  assert.equal(got.data.request, undefined, 'the person is named by the permission principal, no extra field');
  assert.ok(policyReadsAsApp(got), 'the policy read carries the App bearer');
});

// REQ-138 (must-exclude): when the App lacks READ METADATA the statements live only in the Permission Required entry; the rest of the answer
// (warnings, message, error) never carries raw GRANT SQL, so no banner can print it.
test('D-SL-9A (REQ-417): Permission Required lists only the grants the App lacks; the full set only when the grant check itself failed', async () => {
  const lacking = await launchWith([...READS, ...LIVE_APP_HOLDS], 'main.s.orders', { policy: 'refused' });
  assert.deepEqual((lacking.data.permissions || []).map((p) => p.statements), [['GRANT READ METADATA ON TABLE `main`.`s`.`orders` TO `sp-app-id`']], JSON.stringify(lacking.data));
  const I = require('../lib/inspireImplement');
  const { IMPLEMENT_SOURCE_NEEDS } = require('../lib/implementNeeds');
  const held = I.accessPlan('main.s.orders', [...LIVE_APP_HOLDS], 'sp-app-id', { needs: IMPLEMENT_SOURCE_NEEDS, refused: ['READ METADATA'] });
  assert.deepEqual(held.grants.map((g) => g.privilege), ['READ METADATA'], JSON.stringify(held));
  const failed = I.accessPlan('main.s.orders', null, 'sp-app-id', { needs: IMPLEMENT_SOURCE_NEEDS });
  assert.deepEqual(failed.grants.map((g) => g.privilege).sort(), IMPLEMENT_SOURCE_NEEDS.map(([p]) => p).sort(), 'a failed check names the full set');
});
  const statements = (failed.data.permissions || []).flatMap((p) => p.statements);
  for (const privilege of ['SELECT', 'READ METADATA']) assert.ok(statements.some((s) => s.startsWith(`GRANT ${privilege} ON`) && s.endsWith('TO `sp-app-id`')), `${privilege} missing from the full set: ${JSON.stringify(failed.data)}`);
  assert.ok(statements.length > 1, `a failed check names the full set: ${JSON.stringify(statements)}`);
});

test('REQ-138: a missing App READ METADATA puts the GRANT only in Permission Required, never as raw SQL in a warning or message', async () => {
  const got = await launchWith([...READS, ...LIVE_APP_HOLDS], 'main.s.orders', { policy: 'refused' });
  assert.equal(got.status, 200, JSON.stringify(got.data));
  const permissions = got.data.permissions || [];
  assert.equal(permissions.length, 1, JSON.stringify(got.data));
  assert.match(permissions[0].statements.join('\n'), /^GRANT READ METADATA ON TABLE /, 'the statement is offered in the dialog');
  const { permissions: _dialog, ...rest } = got.data;
  assert.doesNotMatch(JSON.stringify(rest), /GRANT |READ METADATA ON/, `raw SQL outside the dialog: ${JSON.stringify(rest).slice(0, 300)}`);
});

test('SEC-01 (W1, REQ-418): the READ METADATA grant is printed for the App, never run at Discover, and Discover still starts', async () => {
  const got = await launchWith([...OWNS, ...LIVE_APP_HOLDS], 'main.s.orders', { policy: 'refused' });
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.deepEqual(got.live.grants, [], 'no grant runs with the sign-in');
  assert.equal(got.live.readMetadata, false);
  assert.deepEqual((got.data.permissions || []).map((p) => p.statements), [['GRANT READ METADATA ON TABLE `main`.`s`.`orders` TO `sp-app-id`']], JSON.stringify(got.data));
  assert.ok(policyReadsAsApp(got), 'the policy read carries the App bearer');
});

// REQ-138: the installer granted the App catalog-level read (USE CATALOG, USE SCHEMA, SELECT, BROWSE, READ METADATA, READ VOLUME). The tables
// inherit it, so the App's policy read succeeds: Discover starts with no grant run, no Permission Required, and no warning or raw SQL.
const INSTALLER_CATALOG_READ = ['USE_CATALOG', 'USE_SCHEMA', 'SELECT', 'BROWSE', 'READ_METADATA']
  .map((privilege) => ({ level: 'catalog', privilege, principal: 'sp-app-id', mine: 'false', me: PERSON_EMAIL }));

test('REQ-138: an inherited catalog-level READ METADATA of the App is honoured: no table grant, no Permission Required, no warning', async () => {
  const got = await launchWith([...READS, ...INSTALLER_CATALOG_READ], 'main.s.orders', { policy: 'refused', readMetadata: true });
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.ok(runCreated(got), 'Discover starts');
  assert.deepEqual(got.live.grants, [], 'no grant runs, with any sign-in');
  assert.deepEqual(got.data.permissions || [], [], 'nothing to ask for');
  assert.doesNotMatch(JSON.stringify(got.data), /GRANT |READ METADATA/, 'no raw SQL or privilege in the answer the UI shows');
  assert.deepEqual((got.data.warnings || []).filter((w) => /grant|permission|privilege|access|cannot read/i.test(w)), [], 'no access banner text when access is fine');
});

// REQ-593a/d (L7b): every table, schema or catalog read of the launch check carries the person's token; the App's token reads none of them.
const READS_OF_DATA = (call) => /^\/api\/2\.1\/unity-catalog\/(schemas|tables|policies)/.test(call.path.split('?')[0])
  || /information_schema|LIMIT 0/.test(String((call.body && call.body.statement) || ''));

test('T-593L7b-02 (RC5-597-05): the launch read check lists every table and schema as the person, and reads the policies as the App the job runs as', async () => {
  const got = await launchWith(OWNS, 'main');
  const reads = got.calls.filter(READS_OF_DATA);
  assert.ok(reads.length > 0, 'the check reads something');
  // The one App-token call allowed is the job's LIMIT 0 probe of a table (no rows are read); every schema, table and information_schema read is the person's, and every policy read is the App's.
  const isProbe = (c) => /\/sql\/statements/.test(c.path) && /LIMIT 0/.test(String((c.body && c.body.statement) || ''));
  assert.deepEqual(reads.filter((c) => c.token !== (/\/policies\//.test(c.path) ? SP_TOKEN : PERSON) && !isProbe(c)).map((c) => `${c.path.split('?')[0]} ${c.token}`), [], 'the person token lists, the App token reads the policies, bar the LIMIT 0 probe');
});

test('T-593L7b-03: a table the App could read but the person cannot is No access with Request Access for the person, and no App read is made (fail before: App probe)', async () => {
  const live = { appReads: true, grants: [], policy: '', readMetadata: false };
  const base = workspaceFor(OWNS, live);
  const denyPerson = (call) => (/LIMIT 0/.test(String((call.body && call.body.statement) || '')) && call.token === PERSON ? DENIED('main.s.orders') : base(call));
  const workspace = await fakeWorkspace(denyPerson);
  let inspire = null;
  try {
    inspire = await startInspire({ DATABRICKS_HOST: workspace.url, NOTEBOOK_PATH: '/Shared/inspire/dbx_inspire_ai_agent', ...APP_ENV });
    const resp = await fetch(`${inspire.url}/api/run/check`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...signedIn },
      body: JSON.stringify({ params: { '00_business_name': 'Acme', '02_inspire_database': 'main._inspire', '01_uc_metadata': 'main.s.orders' } }) });
    const data = await resp.json();
    assert.equal(resp.status, 403, JSON.stringify(data));
    assert.equal(data.request, 'person');
    assert.deepEqual(data.unreadable, ['main.s.orders']);
    assert.ok((data.permissions || []).some((p) => p.principal === PERSON_EMAIL), JSON.stringify(data.permissions));
    assert.equal(workspace.calls.filter((c) => c.token === SP_TOKEN && READS_OF_DATA(c)).length, 0, 'the App reads no table');
  } finally {
    if (inspire) await inspire.stop();
    await workspace.close();
  }
});

test('T-593L7b-04: with no person token the launch check and the launch answer 401 with the sign-in wording and never fall back to the App (fail before: 403 or 200)', async () => {
  const workspace = await fakeWorkspace(workspaceFor(OWNS, { appReads: true, grants: [], policy: '', readMetadata: false }));
  let inspire = null;
  try {
    inspire = await startInspire({ DATABRICKS_HOST: workspace.url, NOTEBOOK_PATH: '/Shared/inspire/dbx_inspire_ai_agent', ...APP_ENV });
    for (const route of ['/api/run/check', '/api/run', '/api/inspire/plan/start']) {
      const resp = await fetch(`${inspire.url}${route}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': PERSON_EMAIL },
        body: JSON.stringify({ warehouse_id: 'wh', inspire_database: 'main._inspire', plan: { runs: [{ run_no: 1, name: 'r', tables: ['main.s.orders'] }] },
          params: { '00_business_name': 'Acme', '02_inspire_database': 'main._inspire', '01_uc_metadata': 'main.s.orders' } }) });
      const data = await resp.json();
      assert.equal(resp.status, 401, `${route} ${JSON.stringify(data)}`);
      assert.match(data.error, /your own sign-in/, route);
    }
    assert.equal(workspace.calls.filter((c) => c.token === SP_TOKEN && READS_OF_DATA(c)).length, 0, 'no App read stands in for the person');
  } finally {
    if (inspire) await inspire.stop();
    await workspace.close();
  }
});
