// REQ-387: the Data step never offers Inspire's own state schema (the configured INSPIRE_DATABASE: __inspire_session, __inspire_step, ...).
// A user schema that merely starts with an underscore, and a same-named schema in another catalog, stay listed.
const test = require('node:test');
const assert = require('node:assert/strict');
const { fakeWorkspace, startInspire } = require('./support/serverProcess');

const SP_TOKEN = 'sp-token';
const PERSON = 'person-token';
const PERSON_EMAIL = ['pat.lee', 'example.com'].join('@');
const APP_ENV = { NODE_ENV: 'production', DATABRICKS_CLIENT_ID: 'inspire-client', DATABRICKS_CLIENT_SECRET: 'inspire-secret' };

function answer(call) {
  const url = new URL(`http://x${call.path}`);
  if (call.path === '/oidc/v1/token') return [200, { access_token: SP_TOKEN, expires_in: 3600 }];
  if (call.path.startsWith('/api/2.0/preview/scim/v2/Me')) return [200, call.token === SP_TOKEN ? { userName: 'sp', applicationId: 'sp' } : { userName: PERSON_EMAIL }];
  if (url.pathname === '/api/2.1/unity-catalog/schemas') return [200, { schemas: ['_inspire', '_scratch', 'sales'].map((name) => ({ name })) }];
  return null;
}

async function schemasOf(catalog) {
  const workspace = await fakeWorkspace(answer);
  let inspire = null;
  try {
    inspire = await startInspire({ DATABRICKS_HOST: workspace.url, NOTEBOOK_PATH: '/Shared/inspire/dbx_inspire_ai_agent', INSPIRE_DATABASE: 'main._inspire', ...APP_ENV });
    const resp = await fetch(`${inspire.url}/api/catalogs/${catalog}/schemas?warehouse_id=wh`,
      { headers: { 'x-forwarded-access-token': PERSON, 'x-forwarded-email': PERSON_EMAIL } });
    const data = await resp.json();
    assert.equal(resp.status, 200, JSON.stringify(data));
    return data.schemas.map((s) => s.full_name);
  } finally {
    if (inspire) await inspire.stop();
    await workspace.close();
  }
}

test("REQ-387: the Data step hides Inspire's own state schema _inspire", async () => {
  assert.deepEqual(await schemasOf('main'), ['main._scratch', 'main.sales']);
});

test('REQ-387: the state schema name only hides it in the configured catalog, other _inspire and underscore schemas stay', async () => {
  assert.deepEqual(await schemasOf('other'), ['other._inspire', 'other._scratch', 'other.sales']);
});
