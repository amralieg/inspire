const test = require('node:test');
const assert = require('node:assert/strict');
const { triggerDemoDataPipeline } = require('../lib/demoDataPipeline');

async function startedDiscoveryParams(recorded = []) {
  const created = [];
  const fetcher = async (host, token, url, init) => {
    if (url === '/api/2.1/jobs/create') {
      created.push(JSON.parse(init.body));
      return { ok: true, json: async () => ({ job_id: 7 }) };
    }
    if (url === '/api/2.1/jobs/run-now') return { ok: true, json: async () => ({ run_id: 9 }) };
    if (url.startsWith('/api/2.0/permissions/jobs/')) return { ok: true, json: async () => ({}) };
    throw new Error(`unexpected call ${url}`);
  };
  await triggerDemoDataPipeline(fetcher, () => 'https://h/run', 'https://h', 't', {
    description: 'A sample business', businessName: 'Example Org', inspireDatabase: 'main._inspire', sessionId: '42',
    cluster_id: '', resolveWorkspaceNotebookObjectPath: async (host, token, p) => p, launchedBy: 'pat',
    recordRun: async (run) => { recorded.push(run); return { recorded: true }; },
  });
  return created[0].tasks.find((task) => task.task_key === 'inspire_discovery').notebook_task.base_parameters;
}

test('the sample-data start hands discovery the readable-table list and the table details', async () => {
  const params = await startedDiscoveryParams();
  assert.equal(params['20_readable_tables'], '{{tasks.generate_demo_data.values.readable_tables}}');
  assert.equal(params['21_metadata_snapshot'], 'generated-by-this-run');
});

test('the generate step publishes the readable-table list the discovery task reads', () => {
  const source = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../dbx_generate_demo_data.py'), 'utf8');
  assert.match(source, /_set_task_value\("readable_tables"/);
});

test('REQ-1591: the sample-data run is recorded with its launcher and session', async () => {
  const recorded = [];
  await startedDiscoveryParams(recorded);
  assert.equal(recorded.length, 1);
  assert.deepEqual({ runId: recorded[0].runId, jobId: recorded[0].jobId, sessionId: recorded[0].sessionId, launchedBy: recorded[0].launchedBy, inspireDatabase: recorded[0].inspireDatabase },
    { runId: 9, jobId: 7, sessionId: '42', launchedBy: 'pat', inspireDatabase: 'main._inspire' });
});

test('REQ-1593: the sample-data discovery gets the reporting currency and the rates', async () => {
  const params = await startedDiscoveryParams();
  assert.match(params.currency, /^[A-Z]{3}$/);
  assert.equal(params.currency_default, 'true');
  assert.ok(Object.keys(JSON.parse(params.currency_rates).rates).length > 0);
});

test('REQ-1597: the sample-data start hands the generate task the chat model the App uses', async () => {
  const created = [];
  const fetcher = async (host, token, url, init) => {
    if (url === '/api/2.1/jobs/create') { created.push(JSON.parse(init.body)); return { ok: true, json: async () => ({ job_id: 7 }) }; }
    if (url === '/api/2.1/jobs/run-now') return { ok: true, json: async () => ({ run_id: 9 }) };
    if (url.startsWith('/api/2.0/permissions/jobs/')) return { ok: true, json: async () => ({}) };
    throw new Error(`unexpected call ${url}`);
  };
  await triggerDemoDataPipeline(fetcher, () => 'https://h/run', 'https://h', 't', {
    description: 'A sample business', businessName: 'Example Org', inspireDatabase: 'main._inspire', sessionId: '42', chatModel: 'app-chat-model',
    cluster_id: '', resolveWorkspaceNotebookObjectPath: async (host, token, p) => p,
  });
  const generate = created[0].tasks.find((task) => task.task_key === 'generate_demo_data').notebook_task.base_parameters;
  assert.equal(generate.chat_model, 'app-chat-model');
});

test.after(() => require('./support/serverApp').stopServer());

async function demoStartAnswer(world, extra = {}) {
  const S = require('./support/serverApp');
  S.reset({ notebookPresent: true, managers: ['boss@example.com'], importOk: true, folders: { '/Shared': { writers: '*' } }, ...world });
  const got = await S.request('POST', '/api/demo-data/start', { person: 'boss@example.com', body: { business_name: 'Example Org', description: 'A sample business', inspire_database: S.APP_DB, ...extra } });
  let done = got;
  for (let i = 0; i < 50 && done.status === 202; i += 1) {
    await new Promise((r) => setTimeout(r, 100));
    done = await S.request('GET', `/api/run/launch/${got.data.launch_id}`, { person: 'boss@example.com' });
  }
  return { done, job: S.state.createdJob };
}

const emptyModels = (u) => (u.pathname === '/api/2.0/serving-endpoints' ? { data: { endpoints: [] } } : u.pathname.startsWith('/ai-gateway/') && u.pathname.endsWith('/models') ? { data: {} } : null);

test('REQ-1597: the start route answers 424 no_chat_model when the serving endpoints were read and neither they nor the gateway name a chat model', async () => {
  const { done } = await demoStartAnswer({ respond: emptyModels });
  assert.equal(done.status, 424, done.text);
  assert.equal(done.data.code, 'no_chat_model');
});

test('REQ-1597: a rate-limited serving-endpoints list is not a refusal; the generate task picks its own model', async () => {
  const { done, job } = await demoStartAnswer({ modelRateLimited: true });
  assert.notEqual(done.status, 424, done.text);
  const generate = job.tasks.find((task) => task.task_key === 'generate_demo_data').notebook_task.base_parameters;
  assert.equal(generate.chat_model, '');
});

test('REQ-1597: a refused serving-endpoints list is not a refusal', async () => {
  const listDenied = (u) => (u.pathname === '/api/2.0/serving-endpoints' ? { status: 403, data: { error_code: 'PERMISSION_DENIED' } } : u.pathname.startsWith('/ai-gateway/') && u.pathname.endsWith('/models') ? { data: {} } : null);
  const { done } = await demoStartAnswer({ respond: listDenied });
  assert.notEqual(done.status, 424, done.text);
});

test('REQ-1597: the chat model named in the request wins over the workspace list', async () => {
  const { done, job } = await demoStartAnswer({ respond: emptyModels }, { chat_model: 'my-chat-model' });
  assert.notEqual(done.status, 424, done.text);
  assert.equal(job.tasks.find((task) => task.task_key === 'generate_demo_data').notebook_task.base_parameters.chat_model, 'my-chat-model');
});

test('D-C166-11: under the no-person-grants header the demo-data start creates no job that runs the generator, which grants, and says it was not run', async () => {
  const S = require('./support/serverApp');
  const start = async (headers) => {
    S.reset({ notebookPresent: true, managers: ['boss@example.com'], importOk: true, folders: { '/Shared': { writers: '*' } } });
    const got = await S.request('POST', '/api/demo-data/start', { person: 'boss@example.com', headers, body: { business_name: 'Example Org', description: 'A sample business', inspire_database: S.APP_DB } });
    let done = got;
    for (let i = 0; i < 50 && done.status === 202; i += 1) {
      await new Promise((r) => setTimeout(r, 100));
      done = await S.request('GET', `/api/run/launch/${got.data.launch_id}`, { person: 'boss@example.com' });
    }
    const generators = [S.state.createdJob].filter((j) => j && JSON.stringify(j).includes('dbx_generate_demo_data'));
    return { done, generators, writes: S.state.calls.filter((c) => /\/permissions\//.test(c.path) && c.method !== 'GET') };
  };
  const control = await start({});
  assert.equal(control.generators.length, 1, `the control start creates the generator job: ${control.done.status} ${control.done.text}`);
  const held = await start({ 'X-Inspire-No-Person-Grants': '1' });
  assert.deepEqual([held.generators, held.writes], [[], []], held.done.text);
  assert.match(held.done.text, /not run: POST \/api\/2\.1\/jobs\/create \(a job whose code grants\)/);
  assert.equal(held.done.status, 403, held.done.text);
});

test('REQ-1597: a gateway that refuses its model list is a 424 that names the grant, not the generic none-served text', async () => {
  const gatewayDenied = (u) => (u.pathname === '/api/2.0/serving-endpoints' ? { data: { endpoints: [] } } : u.pathname.startsWith('/ai-gateway/') && u.pathname.endsWith('/models') ? { status: 403, data: { error_code: 'PERMISSION_DENIED' } } : null);
  const { done } = await demoStartAnswer({ respond: gatewayDenied });
  assert.equal(done.status, 424, done.text);
  assert.equal(done.data.code, 'no_chat_model');
  assert.match(done.data.error, /EXECUTE on the system\.ai model service/);
});

test('REQ-1589: under the no-person-grants header the sample-data job is created and run with code that grants nothing; without it grants stay', async () => {
  const P = require('../lib/requestPerson');
  const start = async (headers) => {
    const created = [];
    let refused = '';
    const fetcher = async (host, token, url, init) => {
      if (url === '/api/2.1/jobs/create') {
        refused = P.grantNotRun(url, init);
        if (refused) return { ok: false, status: 403, text: async () => refused };
        created.push(JSON.parse(init.body));
        return { ok: true, json: async () => ({ job_id: 7 }), clone() { return { text: async () => '{"job_id":7}' }; }, text: async () => '{"job_id":7}' };
      }
      if (url === '/api/2.1/jobs/run-now') return { ok: true, json: async () => ({ run_id: 9 }) };
      return { ok: true, json: async () => ({}) };
    };
    const run = () => triggerDemoDataPipeline(fetcher, () => 'https://h/run', 'https://h', 't', {
      description: 'A sample business', businessName: 'Example Org', inspireDatabase: 'main._inspire', sessionId: '42',
      cluster_id: '', resolveWorkspaceNotebookObjectPath: async (host, token, p) => p, launchedBy: 'pat',
    });
    const out = await new Promise((done, fail) => P.withoutGrantsWhenAsked({ headers }, {}, () => run().then(done, fail)));
    return { out, params: created[0]?.tasks[0].notebook_task.base_parameters, refused };
  };
  const held = await start({ [P.NO_PERSON_GRANTS_HEADER]: '1' });
  assert.equal(held.out.run_id, 9);
  assert.equal(held.params.no_person_grants, 'yes');
  const free = await start({});
  assert.equal(free.out.run_id, 9);
  assert.equal(free.params.no_person_grants, 'no');
});

test('REQ-1589: the generate notebook runs no GRANT when no_person_grants is yes', () => {
  const source = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../dbx_generate_demo_data.py'), 'utf8');
  assert.match(source, /no_person_grants = \(dbutils\.widgets\.get\("no_person_grants"\)/);
  for (const call of ['_grant_schema_access(track_catalog', '_grant_schema_access(inspire_catalog', '_grant_inspire_app_service_principal(\n        _sp_id']) {
    const at = source.indexOf(call);
    assert.ok(at > 0 && /if not no_person_grants:\n\s*$/.test(source.slice(0, at)), call);
  }
});
