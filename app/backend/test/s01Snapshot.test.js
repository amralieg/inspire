'use strict';
// REQ-593a C47-S01: the launch reads the metadata of the scope as the signed-in person, saves it in the person's run folder, and hands the job its path
// (21_metadata_snapshot). T-S01-01 (rows = what the person's token returns), T-S01-02 (never the App's token), T-S01-09 (plain refusals).
const test = require('node:test');
const assert = require('node:assert/strict');
const zlib = require('node:zlib');
const { fakeWorkspace, startInspire } = require('./support/serverProcess');
const { workspaceFor, SIGNED_IN, PERSON, SP_TOKEN, APP_ENV, JOB } = require('./support/c23SecLaunch');
const { NO_READABLE_LIST_MESSAGE, SNAPSHOT_FAILED_MESSAGE } = require('../lib/metadataSnapshot');

const VISIBLE = { [PERSON]: ['orders'], [SP_TOKEN]: ['orders', 'secret_payroll'] };

function answerFor(opts) {
  const base = workspaceFor({ tables: ['main.s.orders'], personProbe: 'ok', ...opts }, { personGets: [], inflight: 0, peak: 0, throttled: 0 });
  return (call) => {
    const sql = String((call.body && call.body.statement) || '');
    const view = /information_schema`?\.`?(\w+)`?/.exec(sql);
    if (view && !/LIMIT 0/.test(sql)) {
      if (opts.snapshotDenied) return [400, { status: { state: 'FAILED', error: { message: 'PERMISSION_DENIED' } } }];
      const names = VISIBLE[call.token] || [];
      const cols = /SELECT (.*) FROM/.exec(sql)[1].split(', ');
      const row = (t) => cols.map((c) => (/table_name/.test(c) ? t : /schema/.test(c) ? 's' : /catalog/.test(c) ? 'main' : `${c}_v`));
      return [200, { status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: cols.map((name) => ({ name })) } }, result: { data_array: view[1] === 'schemata' ? [row('')] : names.map(row) } }];
    }
    if (call.path === '/api/2.0/workspace/mkdirs') return [200, {}];
    if (call.path === '/api/2.0/workspace/import') return opts.importFails ? [500, { message: 'no' }] : [200, {}];
    return base(call);
  };
}

async function launch(opts = {}) {
  const workspace = await fakeWorkspace(answerFor(opts));
  let inspire = null;
  try {
    inspire = await startInspire({ DATABRICKS_HOST: workspace.url, NOTEBOOK_PATH: '/Shared/inspire/dbx_inspire_ai_agent', ...APP_ENV });
    const resp = await fetch(`${inspire.url}/api/run`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...SIGNED_IN },
      body: JSON.stringify({ params: { '00_business_name': 'Acme', '02_inspire_database': 'main._inspire', '01_uc_metadata': 'main.s.orders', '21_metadata_snapshot': '/forged', '22_run_agent_version': 'v0.0.1' } }) });
    const data = await resp.json();
    return { status: resp.status, data, calls: workspace.calls };
  } finally {
    if (inspire) await inspire.stop();
    await workspace.close();
  }
}

const jobParams = (calls) => { const c = calls.find((x) => JOB.test(x.path.split('?')[0])); return c ? JSON.stringify(c.body) : ''; };
const infoSchema = (calls) => calls.filter((c) => /information_schema/.test(String((c.body && c.body.statement) || '')) && !/LIMIT 0/.test(c.body.statement));

test('T-S01-01: the launch hands the job a snapshot path in the run folder; its rows are the person\'s, a table only the App can read is absent', async () => {
  const got = await launch();
  assert.equal(got.status, 200, JSON.stringify(got.data));
  const params = jobParams(got.calls);
  const m = /21_metadata_snapshot\\?":\\?"([^"\\]+)/.exec(params);
  assert.ok(m && /\.inspire_snapshots\/\d+\.jsonl\.gz$/.test(m[1]) && m[1] !== '/forged', params.slice(0, 300));
  const imp = got.calls.find((c) => c.path === '/api/2.0/workspace/import');
  assert.ok(imp, 'the snapshot is saved');
  const text = zlib.gunzipSync(Buffer.from(imp.body.content, 'base64')).toString();
  assert.match(text, /"table_name":"orders"/);
  assert.ok(!/secret_payroll/.test(text), 'a table the person cannot read is absent');
});

test('T-S01-02: every snapshot SELECT and the snapshot write use the person\'s token, never the App\'s', async () => {
  const got = await launch();
  const reads = infoSchema(got.calls);
  assert.ok(reads.length >= 8, `one SELECT per view: ${reads.length}`);
  assert.deepEqual([...new Set(reads.map((c) => c.token))], [PERSON]);
  assert.equal(got.calls.find((c) => c.path === '/api/2.0/workspace/import').token, PERSON);
});

test('T-S01-09: a snapshot that cannot be read or saved refuses in plain words, starts no job and never falls back', async () => {
  for (const opts of [{ snapshotDenied: true }, { importFails: true }]) {
    const got = await launch(opts);
    assert.ok(got.status >= 400, JSON.stringify(got.data));
    assert.equal(jobParams(got.calls), '', 'no job starts');
    const text = JSON.stringify(got.data);
    assert.ok(text.includes(SNAPSHOT_FAILED_MESSAGE.slice(0, 40)), text);
  }
});

test('T-S01-09: both refusals name the missing piece and the next step, with no id or path', () => {
  for (const m of [NO_READABLE_LIST_MESSAGE, SNAPSHOT_FAILED_MESSAGE]) {
    assert.match(m, /did not start/);
    assert.match(m, /Launch/);
    assert.ok(!/\d|\/|_[a-z]|[a-z]_/.test(m.replace('go/inspire', '')), m);
  }
  assert.match(NO_READABLE_LIST_MESSAGE, /list of tables you can read/);
  assert.match(NO_READABLE_LIST_MESSAGE, /Open the Data step again/);
});

test('T-S01-11: the writer\'s file parses in the loader\'s format: one {view, columns...} object per row, catalog in the row', async () => {
  const { buildMetadataSnapshot, VIEWS } = require('../lib/metadataSnapshot');
  const executeSql = async (h, t, w, sql) => { const v = /information_schema`\.`(\w+)`/.exec(sql)[1]; return { result: { data_array: [VIEWS[v].cols.map((c) => `${c}_x`)] } }; };
  const { gz } = await buildMetadataSnapshot({ executeSql, host: 'h', warehouseId: 'w', personToken: PERSON, scope: 'main.s.orders' });
  const rows = zlib.gunzipSync(gz).toString().trim().split('\n').map((l) => JSON.parse(l));
  assert.deepEqual(rows.map((r) => r.view), Object.keys(VIEWS));
  for (const r of rows) assert.deepEqual(Object.keys(r), ['view', ...VIEWS[r.view].cols]);
  assert.equal(rows.find((r) => r.view === 'columns').table_catalog, 'table_catalog_x');
});
