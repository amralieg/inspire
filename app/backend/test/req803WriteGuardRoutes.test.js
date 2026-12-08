// REQ-803 R1 end to end: the run check may answer the write guard from its 60 s cache; a launch (POST /api/run) never does.
// Same fake workspace and real server process as sec01_launch_gate.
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
// The launcher owns the catalog of the picked table, so today Discover grants the App read access with the launcher's sign-in.
const OWNS = [
  { level: 'catalog', privilege: 'OWNER', principal: PERSON_EMAIL, mine: 'true', me: PERSON_EMAIL },
  { level: 'catalog', privilege: 'USE_CATALOG', principal: 'account users', mine: 'true', me: PERSON_EMAIL },
  { level: 'schema', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: PERSON_EMAIL },
  { level: 'table', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: PERSON_EMAIL },
];
const READ_ONLY_HELD = ['USE_CATALOG', 'USE_SCHEMA', 'SELECT', 'BROWSE', 'READ_METADATA'];
const JOB = /^\/api\/2\.[0-9]\/jobs\/(create|run-now|runs\/submit)$/;

// live: { appReads, personReads, held: { 'schema/main.s': ['MODIFY'] }, grants: [] }
function workspaceFor(live) {
  return (call) => {
    const url = new URL(`http://x${call.path}`);
    const sql = String((call.body && call.body.statement) || '');
    if (call.path === '/oidc/v1/token') return [200, { access_token: SP_TOKEN, expires_in: 3600 }];
    if (url.pathname.startsWith('/api/2.0/preview/scim/v2/Me')) {
      return [200, call.token === SP_TOKEN ? { userName: 'sp-app-id', applicationId: 'sp-app-id', displayName: 'inspire-app' } : { userName: PERSON_EMAIL }];
    }
    // W2: the SP's effective permissions on each securable (spCatalogs.js heldOn reads privilege_assignments[].privileges[].privilege).
    const eff = url.pathname.match(/^\/api\/2\.1\/unity-catalog\/effective-permissions\/(catalog|schema|table)\/(.+)$/);
    if (eff) {
      const key = `${eff[1]}/${decodeURIComponent(eff[2])}`;
      const held = (live.held && live.held[key]) || (key === 'schema/main._inspire' ? [...READ_ONLY_HELD, 'CREATE_TABLE'] : READ_ONLY_HELD);
      live.effective.push(key);
      return [200, { privilege_assignments: [{ principal: url.searchParams.get('principal') || 'sp-app-id', privileges: held.map((privilege) => ({ privilege })) }] }];
    }
    if (/^\/api\/2\.1\/unity-catalog\/tables\//.test(url.pathname)) return [200, { full_name: decodeURIComponent(url.pathname.split('/').pop()) }];
    if (url.pathname === '/api/2.0/sql/statements') {
      if (/LIMIT 0/.test(sql)) {
        if (call.token === SP_TOKEN) return live.appReads ? rows([]) : DENIED('main.s.orders');
        return live.personReads ? rows([]) : DENIED('main.s.orders');
      }
      if (/^\s*GRANT /i.test(sql)) {
        live.grants.push([sql, call.token]);
        if (call.token === PERSON && sql.includes('`sp-app-id`')) live.appReads = true;
        return rows([]);
      }
      if (/information_schema/.test(sql)) return rows(call.token === PERSON ? OWNS : []);
    }
    if (url.pathname === '/api/2.0/workspace/get-status' && url.searchParams.get('path') === '/Shared/inspire/dbx_inspire_ai_agent') {
      return [200, { object_type: 'NOTEBOOK', path: url.searchParams.get('path') }];
    }
    if (url.pathname === '/api/2.1/unity-catalog/schemas') return [200, { schemas: [{ name: 's', catalog_name: 'main' }] }];
    if (url.pathname === '/api/2.1/unity-catalog/tables') return [200, { tables: [{ name: 'orders', schema_name: 's', catalog_name: 'main', table_type: 'MANAGED' }] }];
    if (url.pathname === '/api/2.1/jobs/create') return [200, { job_id: 7 }];
    if (url.pathname === '/api/2.1/jobs/run-now') return [200, { run_id: 99 }];
    if (url.pathname === '/api/2.1/jobs/runs/submit') return [200, { run_id: 99 }];
    return null;
  };
}

const text = (data) => JSON.stringify(data);

test('REQ-803 R1: a launch within 60 s of a cached "no writes" run check is refused when the App has since been given MODIFY', async () => {
  const live = { appReads: true, personReads: true, held: {}, grants: [], effective: [] };
  const workspace = await fakeWorkspace(workspaceFor(live));
  let inspire = null;
  const post = (route) => fetch(`${inspire.url}${route}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...signedIn },
    body: JSON.stringify({ params: { '00_business_name': 'Acme', '02_inspire_database': 'main._inspire', '01_uc_metadata': 'main.s.orders' } }) });
  try {
    inspire = await startInspire({ DATABRICKS_HOST: workspace.url, NOTEBOOK_PATH: '/Shared/inspire/dbx_inspire_ai_agent', ...APP_ENV });
    const check = await post('/api/run/check');
    assert.equal(check.status, 200, text(await check.json()));
    live.held['table/main.s.orders'] = [...READ_ONLY_HELD, 'MODIFY']; // the App is given MODIFY after the check cached "no writes"
    const jobsBefore = workspace.calls.filter((c) => JOB.test(new URL(`http://x${c.path}`).pathname)).length;
    const launch = await post('/api/run');
    const data = await launch.json();
    assert.ok(launch.status >= 400 && launch.status < 500, `the launch must be refused: ${launch.status} ${text(data)}`);
    assert.match(text(data), /REVOKE MODIFY ON TABLE `?main`?\.`?s`?\.`?orders`? FROM /, text(data));
    assert.equal(workspace.calls.filter((c) => JOB.test(new URL(`http://x${c.path}`).pathname)).length, jobsBefore, 'no job is triggered');
    const again = await post('/api/run/check'); // may answer from the cache: only that it answers and starts nothing
    assert.ok(again.status < 500, `${again.status}`);
    assert.equal(workspace.calls.filter((c) => JOB.test(new URL(`http://x${c.path}`).pathname)).length, jobsBefore, 'the run check starts no job');
  } finally {
    if (inspire) await inspire.stop();
    await workspace.close();
  }
});
