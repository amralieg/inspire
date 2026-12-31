const test = require('node:test');
const assert = require('node:assert/strict');
const { folderAnswer, folderModel } = require('./support/workspaceFolders');
const { fakeWorkspace, startInspire } = require('./support/serverProcess');
const { PROBE_PREFIX } = require('../lib/ucReads');

const PERSON = 'person-token';
const EMAIL = ['pat', 'example.com'].join('@');
const NOTEBOOK = '/Shared/inspire/dbx_inspire_ai_agent';
const ask = (method, path, body, token = PERSON) => {
  const url = new URL(`http://x${path}`);
  return { method, pathname: url.pathname, searchParams: url.searchParams, body, token };
};
const byToken = (model) => (parent, token) => {
  const grant = (model.folders[parent] || {}).writers;
  return grant === '*' || (Array.isArray(grant) && grant.includes(token));
};

test('the shared fake workspace answers the output folder write check the way a workspace does, allowed and refused', () => {
  const model = folderModel({ folders: { '/Shared': { writers: '*' }, '/Users/pat': { writers: [PERSON] } } });
  const answer = (...args) => folderAnswer(model, ask(...args), byToken(model));
  assert.deepEqual(answer('GET', '/api/2.0/workspace/get-status?path=%2FShared%2Fdemos'), [404, { error_code: 'RESOURCE_DOES_NOT_EXIST', message: '/Shared/demos does not exist' }]);
  assert.equal(answer('GET', '/api/2.0/workspace/get-status?path=%2FShared')[1].object_type, 'DIRECTORY');
  assert.equal(answer('GET', '/api/2.0/workspace/get-status?path=%2F')[1].object_type, 'DIRECTORY');
  assert.deepEqual(answer('POST', '/api/2.0/workspace/mkdirs', { path: '/Shared/probe1' }), [200, {}]);
  assert.deepEqual(answer('GET', '/api/2.0/workspace/list?path=%2FShared')[1].objects, [{ path: '/Shared/probe1', object_type: 'DIRECTORY' }]);
  assert.deepEqual(answer('POST', '/api/2.0/workspace/delete', { path: '/Shared/probe1' }), [200, {}]);
  assert.deepEqual([model.created, model.deleted], [[], ['/Shared/probe1']]);
  assert.deepEqual(answer('POST', '/api/2.0/workspace/mkdirs', { path: '/Users/pat/probe2' }), [200, {}]);
  assert.deepEqual(answer('POST', '/api/2.0/workspace/mkdirs', { path: '/Users/pat/probe3' }, 'someone-else'),
    [403, { error_code: 'PERMISSION_DENIED', message: 'no permission to create /Users/pat/probe3' }]);
  assert.deepEqual(model.created, ['/Users/pat/probe2'], 'a refused create makes nothing');
  assert.equal(answer('GET', '/api/2.1/jobs/get?job_id=1'), null, 'a call that is not about folders is left to the test');
});

function launchAnswer(call) {
  const url = new URL(`http://x${call.path}`);
  if (call.path === '/oidc/v1/token') return [200, { access_token: 'sp-token', expires_in: 3600 }];
  if (call.path.startsWith('/api/2.0/preview/scim/v2/Me')) return [200, { userName: EMAIL }];
  if (/^\/api\/2\.1\/unity-catalog\/tables\//.test(url.pathname)) return [200, { full_name: 'main.s.orders' }];
  // SEC-02 (c23): the launch checks the person's read with a LIMIT 0 on the warehouse, so the fake workspace answers it.
  if (url.pathname === '/api/2.0/sql/statements') return [200, { status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: [] } }, result: { data_array: [] } }];
  if (url.pathname === '/api/2.0/workspace/get-status' && url.searchParams.get('path') === NOTEBOOK) return [200, { object_type: 'NOTEBOOK', path: NOTEBOOK }];
  if (url.pathname === '/api/2.1/jobs/create') return [200, { job_id: 7 }];
  if (url.pathname === '/api/2.1/jobs/run-now') return [200, { run_id: 99 }];
  return null;
}

async function launchOn(folders) {
  const workspace = await fakeWorkspace(launchAnswer, folders ? { folders } : {});
  let inspire = null;
  try {
    inspire = await startInspire({ DATABRICKS_HOST: workspace.url, NOTEBOOK_PATH: NOTEBOOK, NODE_ENV: 'production',
      DATABRICKS_CLIENT_ID: 'inspire-client', DATABRICKS_CLIENT_SECRET: 'inspire-secret', INSPIRE_WAREHOUSE_ID: 'wh' });
    const resp = await fetch(`${inspire.url}/api/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-access-token': PERSON, 'x-forwarded-email': EMAIL },
      body: JSON.stringify({ params: { '00_business_name': 'Acme', '02_inspire_database': 'main._inspire', '01_uc_metadata': 'main.s.orders', '11_generation_path': '/Shared/demos' } }),
    });
    return { status: resp.status, data: await resp.json(), workspace };
  } finally {
    if (inspire) await inspire.stop();
    await workspace.close();
  }
}

// REQ-418: the App writes the run's output, so the App's own write check (its SP token) decides the folder; no person probe is made.
const APP = 'sp-token';
test('a run launched against the shared fake workspace passes the App write check where the App can write, and is refused where it cannot (REQ-418)', async () => {
  const allowed = await launchOn();
  assert.equal(allowed.status, 200, JSON.stringify(allowed.data));
  const probes = allowed.workspace.calls.filter((c) => c.path === '/api/2.0/workspace/mkdirs');
  assert.equal(probes.length, 1, 'one probe, for the App checking the folder it writes to');
  assert.equal(probes[0].token, APP, 'the probe runs with the App\u2019s service principal, never the person\u2019s');
  assert.match(probes[0].body.path, new RegExp(`^/Shared/${PROBE_PREFIX}`));
  assert.deepEqual(allowed.workspace.model.created, [], 'every probe is deleted again');
  assert.ok(allowed.workspace.model.deleted.includes(probes[0].body.path));
  assert.equal(allowed.workspace.calls.filter((c) => c.path === '/api/2.1/jobs/create').length, 1);

  const refused = await launchOn({ '/Shared': { writers: ['someone-else'] } });
  assert.equal(refused.status, 403, JSON.stringify(refused.data));
  assert.deepEqual(refused.data.unwritable, ['/Shared/demos']);
  assert.match(refused.data.error, /^\/Shared\/demos does not exist yet, and the go\/inspire App can't create it, so the run saves no files there/);
  assert.deepEqual(refused.workspace.model.created, []);
  assert.equal(refused.workspace.calls.filter((c) => c.path.startsWith('/api/2.1/jobs/')).length, 0, 'no job is created');
});

// C94-REVIEW-CONSOLE-ERRS: the route lists a folder; a probe for a folder that is not there (optional=1) is an empty 200, a plain read of it stays a 404.
test('GET /api/workspace/list resolves a folder, and answers an optional probe of a missing folder with an empty 200', async () => {
  const listed = [];
  const workspace = await fakeWorkspace((call) => {
    const url = new URL(`http://x${call.path}`);
    if (url.pathname !== '/api/2.0/workspace/list') return null;
    listed.push(url.searchParams.get('path'));
    if (url.searchParams.get('path') === '/Shared/demos') return [200, { objects: [{ path: '/Shared/demos/a', object_type: 'NOTEBOOK' }] }];
    return [404, { error_code: 'RESOURCE_DOES_NOT_EXIST', message: 'not there' }];
  });
  let inspire = null;
  try {
    inspire = await startInspire({ DATABRICKS_HOST: workspace.url, NODE_ENV: 'test' });
    const get = async (path, extra = '') => {
      const resp = await fetch(`${inspire.url}/api/workspace/list?path=${encodeURIComponent(path)}${extra}`, { headers: { 'x-forwarded-access-token': PERSON, 'x-forwarded-email': EMAIL } });
      return { status: resp.status, body: await resp.json() };
    };
    const found = await get('/Shared/demos');
    assert.equal(found.status, 200);
    assert.deepEqual(found.body.files.map((f) => f.path), ['/Shared/demos/a']);
    const probe = await get('/Shared/gone', '&optional=1');
    assert.equal(probe.status, 200, JSON.stringify(probe.body));
    assert.deepEqual(probe.body.files, []);
    assert.equal((await get('/Shared/gone')).status, 404, 'a read that is not a probe still says the folder is not there');
  } finally {
    if (inspire) await inspire.stop();
    await workspace.close();
  }
});
