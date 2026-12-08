'use strict';
// REQ-593a C47-S01 T-S01-10 (D-C50-10): run-again goes through launchDiscover, so it takes a FRESH person-token snapshot; no run-again version is ever sent.
const test = require('node:test');
const assert = require('node:assert/strict');
const { fakeWorkspace, startInspire } = require('./support/serverProcess');
const { workspaceFor, SIGNED_IN, PERSON, PERSON_EMAIL, APP_ENV, JOB } = require('./support/c23SecLaunch');

const OLD_RUN = { state: { life_cycle_state: 'TERMINATED', result_state: 'FAILED' }, tags: { inspire_version: 'v1.6.1' },
  tasks: [{ task_key: 't', notebook_task: { notebook_path: '/Shared/inspire/dbx_inspire_ai_agent', base_parameters: { '00_business_name': 'Acme', '02_inspire_database': 'main._inspire', '01_uc_metadata': 'main.s.orders', '14_session_id': '7100', '21_metadata_snapshot': '/old/snapshot.jsonl.gz' } } }] };

function answer() {
  const base = workspaceFor({ tables: ['main.s.orders'], personProbe: 'ok' }, { personGets: [], inflight: 0, peak: 0, throttled: 0 });
  return (call) => {
    const sql = String((call.body && call.body.statement) || '');
    const view = /information_schema`?\.`?(\w+)`?/.exec(sql);
    if (view && !/LIMIT 0/.test(sql)) {
      const cols = /SELECT (.*) FROM/.exec(sql)[1].split(', ');
      return [200, { status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: cols.map((name) => ({ name })) } }, result: { data_array: [cols.map((c) => (/table_name/.test(c) ? 'orders' : `${c}_v`))] } }];
    }
    if (call.path === '/api/2.0/workspace/mkdirs') return [200, {}];
    if (call.path === '/api/2.0/workspace/import') return [200, {}];
    if (call.path.split('?')[0] === '/api/2.1/jobs/runs/get') return [200, OLD_RUN];
    if (/SELECT launched_by FROM/.test(sql)) return [200, { status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: [{ name: 'launched_by' }] } }, result: { data_array: [[PERSON_EMAIL]] } }];
    const handled = base(call);
    return call.path === '/api/2.0/sql/statements' && !/LIMIT 0/.test(sql) ? [200, { status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: [] } }, result: { data_array: [] } }] : handled;
  };
}

test('T-S01-10: run-again of a session takes a fresh person snapshot and never sends 22_run_agent_version', async () => {
  const workspace = await fakeWorkspace(answer());
  let inspire = null;
  try {
    inspire = await startInspire({ DATABRICKS_HOST: workspace.url, NOTEBOOK_PATH: '/Shared/inspire/dbx_inspire_ai_agent', INSPIRE_DATABASE: 'main._inspire', ...APP_ENV });
    const post = (path, body) => fetch(`${inspire.url}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...SIGNED_IN }, body: JSON.stringify(body) });
    const first = await post('/api/run', { params: { '00_business_name': 'Acme', '02_inspire_database': 'main._inspire', '01_uc_metadata': 'main.s.orders', '14_session_id': '7100' } });
    assert.equal(first.status, 200, (await first.text()).slice(0, 300));
    const seen = workspace.calls.length;
    const resp = await fetch(`${inspire.url}/api/run/99/again`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...SIGNED_IN }, body: JSON.stringify({ session_id: '7200' }) });
    const text = await resp.text();
    assert.equal(resp.status, 200, text.slice(0, 300));
    const calls = workspace.calls.slice(seen);
    const params = JSON.stringify(calls.find((c) => JOB.test(c.path.split('?')[0])).body);
    const m = /21_metadata_snapshot\\?":\\?"([^"\\]+)/.exec(params);
    assert.ok(m && /\.inspire_snapshots\/7200\.jsonl\.gz$/.test(m[1]) && m[1] !== '/old/snapshot.jsonl.gz', `a fresh snapshot, not the old one: ${params.slice(0, 300)}`);
    const reads = calls.filter((c) => /information_schema/.test(String((c.body && c.body.statement) || '')) && !/LIMIT 0/.test(c.body.statement));
    assert.ok(reads.length > 0, 'the snapshot SELECTs ran');
    assert.ok(reads.every((c) => c.token === PERSON), 'every snapshot SELECT used the person token');
    assert.ok(!/22_run_agent_version/.test(params), 'no run-again version is sent');
  } finally {
    if (inspire) await inspire.stop();
    await workspace.close();
  }
});
