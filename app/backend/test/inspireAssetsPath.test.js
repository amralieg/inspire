const test = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeInspireNotebookJobParams, buildDemoInspireDiscoveryParams, INSPIRE_ASSETS_PARAM, withInspireInstallParams } = require('../lib/inspireJobParams');
const { rerunParams } = require('../lib/inspireImplement');
const { triggerDemoDataPipeline } = require('../lib/demoDataPipeline');
const { fakeWorkspace, startInspire } = require('./support/serverProcess');

const ASSETS = '/Workspace/Shared/inspire-ai/assets/v1.3.0';
const NOTEBOOK = '/Shared/inspire/dbx_inspire_ai_agent';

function withAssets(value, run) {
  const saved = process.env.INSPIRE_ASSETS_PATH;
  if (value === undefined) delete process.env.INSPIRE_ASSETS_PATH;
  else process.env.INSPIRE_ASSETS_PATH = value;
  return Promise.resolve().then(run).finally(() => {
    if (saved === undefined) delete process.env.INSPIRE_ASSETS_PATH;
    else process.env.INSPIRE_ASSETS_PATH = saved;
  });
}

test('the agent job parameters carry the installed assets path from INSPIRE_ASSETS_PATH, and never a path a request sends', async () => {
  assert.equal(INSPIRE_ASSETS_PARAM, 'inspire_assets_path');
  await withAssets(` ${ASSETS} `, () => {
    assert.equal(sanitizeInspireNotebookJobParams({ '00_business_name': 'Acme' }).inspire_assets_path, ASSETS);
    assert.equal(sanitizeInspireNotebookJobParams({ '00_business_name': 'Acme', inspire_assets_path: '/Users/x/evil' }).inspire_assets_path, ASSETS);
    assert.equal(buildDemoInspireDiscoveryParams({ inspireDatabase: 'main._inspire', sessionId: '42' }).inspire_assets_path, ASSETS);
  });
  await withAssets(undefined, () => {
    assert.equal('inspire_assets_path' in sanitizeInspireNotebookJobParams({ '00_business_name': 'Acme', inspire_assets_path: '/Users/x/evil' }), false);
  });
});

test('a new launch and a re-run take the assets path from the one helper, and a request never sets it', async () => {
  await withAssets(ASSETS, () => {
    assert.deepEqual(withInspireInstallParams({ top_k: '3', inspire_assets_path: '/Users/x/evil' }), { top_k: '3', inspire_assets_path: ASSETS });
    assert.deepEqual(rerunParams(['top_k', 'inspire_assets_path'], { top_k: '3', inspire_assets_path: '/Users/x/evil' }),
      { top_k: '3', run_profile: 'preview', inspire_assets_path: ASSETS });
    assert.deepEqual(rerunParams(['top_k'], {}), { run_profile: 'preview', inspire_assets_path: ASSETS });
  });
  await withAssets(undefined, () => {
    assert.deepEqual(rerunParams(['top_k', 'inspire_assets_path'], { inspire_assets_path: '/Users/x/evil' }), { run_profile: 'preview' });
    assert.deepEqual(withInspireInstallParams({ inspire_assets_path: '/Users/x/evil' }), {});
  });
});

test('the demo pipeline passes the assets path to its Inspire task', async () => {
  await withAssets(ASSETS, async () => {
    const created = [];
    const fetcher = async (host, token, url, opts = {}) => {
      if (url === '/api/2.0/clusters/list') return { ok: true, json: async () => ({ clusters: [] }) };
      if (url === '/api/2.1/jobs/create') {
        created.push(JSON.parse(opts.body));
        return { ok: true, json: async () => ({ job_id: 7 }) };
      }
      if (url === '/api/2.1/jobs/run-now') return { ok: true, json: async () => ({ run_id: 9 }) };
      throw new Error(`unexpected call ${url}`);
    };
    await triggerDemoDataPipeline(fetcher, () => 'https://h/run', 'https://h', 't', {
      description: 'A retailer with stores', businessName: 'Acme Retail', inspireDatabase: 'main._inspire', sessionId: '42',
      cluster_id: '', resolveWorkspaceNotebookObjectPath: async (host, token, p) => p,
    });
    const [inspire] = created[0].tasks.filter((task) => task.task_key === 'inspire_discovery');
    assert.equal(inspire.notebook_task.base_parameters.inspire_assets_path, ASSETS);
  });
});

async function launchRun(folders, params = { '00_business_name': 'Acme', '02_inspire_database': 'main._inspire', '01_uc_metadata': 'main.s.orders' }) {
  const person = 'person-token';
  const workspace = await fakeWorkspace((call) => {
    const url = new URL(`http://x${call.path}`);
    if (call.path === '/oidc/v1/token') return [200, { access_token: 'sp-token', expires_in: 3600 }];
    if (call.path.startsWith('/api/2.0/preview/scim/v2/Me')) return [200, { userName: ['pat', 'example.com'].join('@') }];
    if (/^\/api\/2\.1\/unity-catalog\/tables\//.test(url.pathname)) return [200, { full_name: 'main.s.orders' }];
    // SEC-02 (c23): the launch checks the person's read with a LIMIT 0 on the warehouse, so the fake workspace answers it.
    if (url.pathname === '/api/2.0/sql/statements') return [200, { status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: [] } }, result: { data_array: [] } }];
    if (url.pathname === '/api/2.0/workspace/get-status' && url.searchParams.get('path') === NOTEBOOK) return [200, { object_type: 'NOTEBOOK', path: NOTEBOOK }];
    if (url.pathname === '/api/2.1/jobs/create') return [200, { job_id: 7 }];
    if (url.pathname === '/api/2.1/jobs/run-now') return [200, { run_id: 99 }];
    return null;
  }, folders ? { folders } : {});
  let inspire = null;
  try {
    inspire = await startInspire({ DATABRICKS_HOST: workspace.url, NOTEBOOK_PATH: NOTEBOOK, NODE_ENV: 'production',
      DATABRICKS_CLIENT_ID: 'inspire-client', DATABRICKS_CLIENT_SECRET: 'inspire-secret', INSPIRE_WAREHOUSE_ID: 'wh', INSPIRE_ASSETS_PATH: ASSETS });
    const resp = await fetch(`${inspire.url}/api/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-access-token': person, 'x-forwarded-email': ['pat', 'example.com'].join('@') },
      body: JSON.stringify({ params }),
    });
    return { status: resp.status, text: await resp.text(), created: workspace.calls.filter((call) => call.path === '/api/2.1/jobs/create'), statements: workspace.calls.filter((call) => call.path === '/api/2.0/sql/statements').map((call) => call.body) };
  } finally {
    if (inspire) await inspire.stop();
    await workspace.close();
  }
}

test('a run the App launches passes the assets path the installer wrote to app.yaml, the way it passes NOTEBOOK_PATH', async () => {
  const run = await launchRun();
  assert.equal(run.status, 200, run.text);
  const [task] = run.created[0].body.tasks;
  assert.equal(task.notebook_task.notebook_path, NOTEBOOK.replace('dbx_inspire_ai_agent', 'inspire_discover'));
  assert.equal(task.notebook_task.base_parameters.inspire_assets_path, ASSETS);
});

// REQ-418: the App writes the run's output, and a run with no folder picked writes to the person's own folder, which the App must reach.
test('a run whose own output folder the App cannot write is refused with 403 and creates no job, and the refusal names that folder', async () => {
  const run = await launchRun({ '/Shared': { writers: [] } });
  assert.equal(run.status, 403, run.text);
  assert.match(run.text, /cannot save to your own folder \/Users\/[^/]+\/inspire_output, and the App cannot write there yet/);
  assert.deepEqual(run.created, []);
});

test('the agent notebook path comes from NOTEBOOK_PATH, which the installer writes, and falls back to /Shared only when it is unset', async () => {
  const { resolveInspireNotebookPath } = require('../lib/demoDataPipeline');
  const saved = process.env.NOTEBOOK_PATH;
  try {
    process.env.NOTEBOOK_PATH = ' /Users/someone@example.com/inspire-ai/inspire-ai/dbx_inspire_ai_agent ';
    const echo = async (host, token, path) => path;
    assert.equal(await resolveInspireNotebookPath('host', 'token', { resolveWorkspaceNotebookObjectPath: echo }), '/Users/someone@example.com/inspire-ai/inspire-ai/dbx_inspire_ai_agent');
    delete process.env.NOTEBOOK_PATH;
    assert.equal(await resolveInspireNotebookPath('host', 'token', { resolveWorkspaceNotebookObjectPath: echo }), '/Shared/inspire-ai/inspire_discover');
  } finally {
    if (saved === undefined) delete process.env.NOTEBOOK_PATH;
    else process.env.NOTEBOOK_PATH = saved;
  }
});

// REQ-617: Databricks refuses a run whose parameter values pass 10,000 characters together, so the large values wait in one row and the job gets a short reference.
const sizeOf = (p) => Object.values(p).reduce((n, v) => n + String(v).length, 0);
const bigParams = (extra) => ({ '00_business_name': 'Acme', '02_inspire_database': 'main._inspire', '01_uc_metadata': 'main.s.orders', ...extra });

test('a Discover run on 9 core tables and a big MVP build launch with parameters under 10,000 characters, the large values saved in one row', async () => {
  const tables = Array.from({ length: 9 }, (_, i) => `main.sales.core_table_${i}`).join(',');
  const asks = { '08_generation_instructions': `RUN PLAN: ${'focus on the revenue drivers of every region; '.repeat(260)}`, '01_uc_metadata': tables };
  for (const params of [bigParams(asks), bigParams({ '08_generation_instructions': 'x'.repeat(14000) })]) {
    assert.ok(sizeOf(params) > 10000);
    const run = await launchRun(undefined, params);
    assert.equal(run.status, 200, run.text);
    const sent = run.created[0].body.tasks[0].notebook_task.base_parameters;
    assert.ok(sizeOf(sent) + Object.keys(sent).join('').length < 10000, `sent ${sizeOf(sent)}`);
    assert.ok(sent.inspire_params_ref, 'a short reference is sent');
    assert.equal(sent['02_inspire_database'], 'main._inspire');
    const row = run.statements.find((s) => /__inspire_launch_params/.test(s.statement) && /INSERT/i.test(s.statement));
    assert.ok(row, 'the spilled values are written to one row');
    const byName = Object.fromEntries(row.parameters.map((p) => [p.name, p.value]));
    assert.equal(byName.ref, sent.inspire_params_ref);
    const spilled = JSON.parse(byName.params);
    for (const [k, v] of Object.entries(params)) assert.equal(k in sent ? sent[k] : spilled[k], v, k);
  }
});

test('a demo launch with a description too long for the 10,000-character parameter limit is refused before any job exists, in plain words (REQ-617)', async () => {
  const calls = [];
  const fetcher = async (host, token, url) => { calls.push(url); return { ok: true, status: 200, json: async () => ({}), text: async () => '{}' }; };
  const launch = (description) => triggerDemoDataPipeline(fetcher, () => 'https://h/run', 'https://h', 't', {
    description, businessName: 'Acme Retail', inspireDatabase: 'main._inspire', sessionId: '42',
    cluster_id: '', resolveWorkspaceNotebookObjectPath: async (host, token, p) => p,
  });
  await assert.rejects(() => launch('x'.repeat(12000)), (e) => e.statusCode === 400 && /description/i.test(e.message) && /characters/.test(e.message) && !/10000 characters/.test(e.message));
  assert.deepEqual(calls, [], 'nothing is created for a refused launch');
  await launch('A retailer with stores and an online shop'); // must keep: a normal description still launches
  assert.ok(calls.length > 0);
});

test('a run whose parameters fit sends them as they are, with no reference and no row', async () => {
  const run = await launchRun();
  const sent = run.created[0].body.tasks[0].notebook_task.base_parameters;
  assert.equal('inspire_params_ref' in sent, false);
  assert.equal(run.statements.some((s) => /__inspire_launch_params/.test(s.statement)), false);
});
