// C49-UPG-02: a launch pinned to a notebook folder the App's principal cannot read says so, and never deletes or re-imports a notebook.
const test = require('node:test');
const assert = require('node:assert/strict');
const { fakeWorkspace, startInspire } = require('./support/serverProcess');

const FOLDER = '/Users/someone@example.com/inspire-ai/inspire-ai';

async function pinnedFolderRefused(statusCode) {
  const workspace = await fakeWorkspace((call) => {
    const url = new URL(`http://x${call.path}`);
    if (call.path === '/oidc/v1/token') return [200, { access_token: 'sp-token', expires_in: 3600 }];
    if (call.path.startsWith('/api/2.0/preview/scim/v2/Me')) return [200, { userName: ['pat', 'example.com'].join('@') }];
    if (/^\/api\/2\.1\/unity-catalog\/tables\//.test(url.pathname)) return [200, { full_name: 'main.s.orders' }];
    if (url.pathname === '/api/2.0/sql/statements') return [200, { status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: [] } }, result: { data_array: [] } }];
    if (url.pathname === '/api/2.0/workspace/get-status' && (url.searchParams.get('path') || '').startsWith(FOLDER)) return [statusCode, { error_code: statusCode === 403 ? 'PERMISSION_DENIED' : 'RESOURCE_DOES_NOT_EXIST', message: 'no access' }];
    if (statusCode === 404 && url.pathname === '/api/2.0/workspace/mkdirs') return [200, {}];
    if (url.pathname === '/api/2.0/workspace/import') return [404, { error_code: 'RESOURCE_DOES_NOT_EXIST', message: `The parent folder (${FOLDER}) does not exist` }];
    return null;
  });
  let inspire = null;
  try {
    inspire = await startInspire({ DATABRICKS_HOST: workspace.url, NOTEBOOK_PATH: `${FOLDER}/inspire_discover`, NODE_ENV: 'production',
      DATABRICKS_CLIENT_ID: 'inspire-client', DATABRICKS_CLIENT_SECRET: 'inspire-secret', INSPIRE_WAREHOUSE_ID: 'wh', INSPIRE_TEST_TAG: '' });
    const resp = await fetch(`${inspire.url}/api/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-access-token': 'person-token', 'x-forwarded-email': ['pat', 'example.com'].join('@') },
      body: JSON.stringify({ params: { '00_business_name': 'Acme', '02_inspire_database': 'main._inspire', '01_uc_metadata': 'main.s.orders' } }),
    });
    const text = await resp.text();
    assert.ok(resp.status >= 400, text);
    assert.ok(text.includes(FOLDER) && /CAN_READ/.test(text), `names the folder and the CAN_READ grant: ${text}`);
    assert.doesNotMatch(text, /does not exist|auto-publish/);
    const touched = workspace.calls.filter((c) => (statusCode === 404 ? /\/workspace\/delete/ : /\/workspace\/(delete|import)/).test(c.path));
    assert.deepEqual(touched, [], 'no notebook is deleted or imported for a person who did not ask to publish');
  } finally {
    if (inspire) await inspire.stop();
    await workspace.close();
  }
}

test('C49-UPG-02: get-status 403 on the pinned notebook names the folder and the grant, and publishes nothing', () => pinnedFolderRefused(403));

// A 404 keeps the auto-publish fallback; when that publish fails on the parent folder the person gets the same plain answer.
test('C49-UPG-02: get-status 404 then an import 404 on the parent names the folder and the grant', () => pinnedFolderRefused(404));
