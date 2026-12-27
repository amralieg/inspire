const test = require('node:test');
const assert = require('node:assert/strict');
const { fakeWorkspace, startInspire } = require('./support/serverProcess');

const SP_TOKEN = 'sp-token';
const PERSON = 'person-token';
const PERSON_EMAIL = ['pat.lee', 'example.com'].join('@');
const APP_ENV = { NODE_ENV: 'production', DATABRICKS_CLIENT_ID: 'inspire-client', DATABRICKS_CLIENT_SECRET: 'inspire-secret', INSPIRE_WAREHOUSE_ID: 'wh' };
const signedIn = { 'x-forwarded-access-token': PERSON, 'x-forwarded-email': PERSON_EMAIL };
const READ_ONLY_HELD = ['USE_CATALOG', 'USE_SCHEMA', 'SELECT', 'BROWSE', 'READ_METADATA'];
const rows = (list) => {
  const keys = Object.keys(list[0] || { x: 1 });
  return [200, { status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: keys.map((name) => ({ name })) } },
    result: { data_array: list.map((r) => keys.map((k) => r[k])) } }];
};

test('the Discover launch check probes the picked tables in one joined statement as the App (REQ-1260)', async () => {
  const probes = [];
  const workspace = await fakeWorkspace((call) => {
    const url = new URL(`http://x${call.path}`);
    const sql = String((call.body && call.body.statement) || '');
    if (call.path === '/oidc/v1/token') return [200, { access_token: SP_TOKEN, expires_in: 3600 }];
    if (url.pathname.startsWith('/api/2.0/preview/scim/v2/Me')) {
      return [200, call.token === SP_TOKEN ? { userName: 'sp-app-id', applicationId: 'sp-app-id', displayName: 'inspire-app' } : { userName: PERSON_EMAIL }];
    }
    const eff = url.pathname.match(/^\/api\/2\.1\/unity-catalog\/effective-permissions\/(catalog|schema|table)\/(.+)$/);
    if (eff) return [200, { privilege_assignments: [{ principal: 'sp-app-id', privileges: READ_ONLY_HELD.map((privilege) => ({ privilege })) }] }];
    if (/^\/api\/2\.1\/unity-catalog\/tables\//.test(url.pathname)) return [200, { full_name: decodeURIComponent(url.pathname.split('/').pop()) }];
    if (url.pathname === '/api/2.0/sql/statements') {
      if (/LIMIT 0/.test(sql)) { if (call.token === SP_TOKEN) probes.push(sql); return rows([]); }
      if (/information_schema/.test(sql)) return rows([]);
    }
    if (url.pathname === '/api/2.0/workspace/get-status') return [200, { object_type: 'NOTEBOOK', path: url.searchParams.get('path') }];
    if (url.pathname === '/api/2.1/unity-catalog/schemas') return [200, { schemas: [{ name: 's', catalog_name: 'main' }] }];
    if (url.pathname === '/api/2.1/unity-catalog/tables') return [200, { tables: ['orders', 'items'].map((name) => ({ name, schema_name: 's', catalog_name: 'main', table_type: 'MANAGED' })) }];
    if (/\/jobs\/(create|run-now|runs\/submit)$/.test(url.pathname)) return [200, { job_id: 7, run_id: 99 }];
    return null;
  });
  let inspire = null;
  try {
    inspire = await startInspire({ DATABRICKS_HOST: workspace.url, NOTEBOOK_PATH: '/Shared/inspire/dbx_inspire_ai_agent', ...APP_ENV });
    await fetch(`${inspire.url}/api/run`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...signedIn },
      body: JSON.stringify({ params: { '00_business_name': 'Acme', '02_inspire_database': 'main._inspire', '01_uc_metadata': 'main.s.orders,main.s.items' } }) });
  } finally {
    if (inspire) await inspire.stop();
    await workspace.close();
  }
  assert.equal(probes.length, 1, JSON.stringify(probes));
  assert.match(probes[0], /UNION ALL/);
});
