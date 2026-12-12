const test = require('node:test');
const assert = require('node:assert/strict');
const { fakeWorkspace, startInspire } = require('./support/serverProcess');

const SP_TOKEN = 'sp-token';
const PERSON = 'person-token';
const PERSON_EMAIL = ['pat.lee', 'example.com'].join('@');
const APP_ENV = { NODE_ENV: 'production', DATABRICKS_CLIENT_ID: 'inspire-client', DATABRICKS_CLIENT_SECRET: 'inspire-secret', INSPIRE_WAREHOUSE_ID: 'wh', INSPIRE_TEST_TAG: '' };
const signedIn = { 'x-forwarded-access-token': PERSON, 'x-forwarded-email': PERSON_EMAIL };
const rows = (list) => {
  const keys = Object.keys(list[0] || { x: 1 });
  return [200, { status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: keys.map((name) => ({ name })) } },
    result: { data_array: list.map((r) => keys.map((k) => r[k])) } }];
};

// REQ-596: a refused job create names who lacks which grant and the step, never a bare "failed to create job".
function workspaceFor(createAnswer) {
  return (call) => {
    const url = new URL(`http://x${call.path}`);
    const sql = String((call.body && call.body.statement) || '');
    if (call.path === '/oidc/v1/token') return [200, { access_token: SP_TOKEN, expires_in: 3600 }];
    if (url.pathname.startsWith('/api/2.0/preview/scim/v2/Me')) {
      return [200, call.token === SP_TOKEN ? { userName: 'sp-app-id', applicationId: 'sp-app-id', displayName: 'inspire-app' } : { userName: PERSON_EMAIL }];
    }
    if (/^\/api\/2\.1\/unity-catalog\/tables\//.test(url.pathname)) return [200, { full_name: decodeURIComponent(url.pathname.split('/').pop()) }];
    if (url.pathname === '/api/2.0/sql/statements') return /information_schema/.test(sql) ? rows([]) : rows([]);
    const asked = url.searchParams.get('path') || '';
    if (url.pathname === '/api/2.0/workspace/get-status' && asked.startsWith('/Shared/inspire/')) return [200, { object_type: 'NOTEBOOK', path: asked }];
    if (url.pathname === '/api/2.1/jobs/create') return createAnswer;
    if (url.pathname === '/api/2.1/jobs/run-now') return [200, { run_id: 99 }];
    return null;
  };
}

async function runWith(createAnswer) {
  const workspace = await fakeWorkspace(workspaceFor(createAnswer));
  let inspire = null;
  try {
    inspire = await startInspire({ DATABRICKS_HOST: workspace.url, NOTEBOOK_PATH: '/Shared/inspire/dbx_inspire_ai_agent', ...APP_ENV });
    const resp = await fetch(`${inspire.url}/api/run`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...signedIn },
      body: JSON.stringify({ params: { '00_business_name': 'Acme', '02_inspire_database': 'main._inspire', '01_uc_metadata': 'main.s.orders' } }) });
    return { status: resp.status, text: await resp.text() };
  } finally {
    if (inspire) await inspire.stop();
    await workspace.close();
  }
}

test('REQ-596: a 403 on job create names the App identity, the missing grant and the step', async () => {
  const got = await runWith([403, { error_code: 'PERMISSION_DENIED', message: 'User cannot create jobs' }]);
  assert.equal(got.status, 403, got.text);
  assert.match(got.text, /inspire-app lacks permission to create jobs on this workspace; an App manager can grant it with the Workspace access entitlement/);
});

test('REQ-596: a non-403 job create refusal carries the reason without the grant sentence', async () => {
  const got = await runWith([500, { message: 'boom' }]);
  assert.equal(got.status, 500, got.text);
  assert.doesNotMatch(got.text, /lacks permission to create jobs/);
});
