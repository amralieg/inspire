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

test('REQ-1597: the start route refuses with a typed error when no chat model is served, and an explicit chat_model wins', () => {
  const source = require('node:fs').readFileSync(require('node:path').join(__dirname, '../server.js'), 'utf8');
  const route = source.slice(source.indexOf("app.post('/api/demo-data/start'"));
  assert.match(route, /askedChatModel \|\| ''\)\.trim\(\) \|\| \(await demoChatModelName\(req\)\)/);
  assert.match(route, /status\(424\)\.json\(\{ error: NO_DEMO_CHAT_MODEL, code: 'no_chat_model' \}\)/);
  assert.match(route, /chatModel,\n\s+discoveryType/);
});
