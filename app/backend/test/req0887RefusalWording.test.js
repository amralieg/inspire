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

const READS_OF_DATA = (call) => /^\/api\/2\.1\/unity-catalog\/(schemas|tables|policies)/.test(call.path.split('?')[0])
  || /information_schema|LIMIT 0/.test(String((call.body && call.body.statement) || ''));

test('REQ-0887 T-593L7b-03 wording: a table the App could read but the person cannot is No access with Request Access for the person, and no App read is made (fail before: App probe)', async () => {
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
    assert.equal(data.error, 'You cannot read 1 table of this scope, so the run did not start. Request Access to each first, or choose other tables you can read:\n- main.s.orders');
    assert.doesNotMatch(data.error, /ask the owner for SELECT/, 'D-G17-6 4g keeps the Request Access copy on the launch check; REQ-0887 wording is the implement-route sentence');
    assert.equal(data.request, 'person');
    assert.deepEqual(data.unreadable, ['main.s.orders']);
    assert.ok((data.permissions || []).some((p) => p.principal === PERSON_EMAIL), JSON.stringify(data.permissions));
    assert.equal(workspace.calls.filter((c) => c.token === SP_TOKEN && READS_OF_DATA(c)).length, 0, 'the App reads no table');
  } finally {
    if (inspire) await inspire.stop();
    await workspace.close();
  }
});
