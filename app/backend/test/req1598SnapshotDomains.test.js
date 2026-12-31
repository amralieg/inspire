'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const zlib = require('node:zlib');
const fs = require('node:fs');
const path = require('node:path');
const { VIEWS, snapshotForLaunch } = require('../lib/metadataSnapshot');
const { createRunPlans, planIdOf } = require('../lib/runPlans');

function fakeWorkspace() {
  const files = new Map();
  const executeSql = async (_h, _t, _w, sql) => {
    const view = Object.keys(VIEWS).find((v) => sql.includes(`\`information_schema\`.\`${v}\``));
    const names = [...sql.matchAll(/IN \(([^)]*)\)/g)].flatMap((m) => m[1].split(',').map((s) => s.trim().replace(/^'|'$/g, '')));
    if (!VIEWS[view].table) return { result: { data_array: [VIEWS[view].cols.map((c) => (c.endsWith('schema') || c === 'schema_name' ? 'sch' : 'cat'))] } };
    return { result: { data_array: names.map((n) => VIEWS[view].cols.map((c) => (c === VIEWS[view].table ? n : c.endsWith('schema') || c === 'schema_name' ? 'sch' : 'cat'))) } };
  };
  const dbFetch = async (_h, _t, url, opts) => {
    if (url === '/api/2.0/workspace/import') {
      const body = JSON.parse(opts.body);
      files.set(`/Workspace${body.path}`, Buffer.from(body.content, 'base64'));
    }
    return { ok: true, status: 200 };
  };
  return { files, executeSql, dbFetch };
}

const tablesIn = (gz) => [...new Set(zlib.gunzipSync(gz).toString().trim().split('\n').map((l) => JSON.parse(l))
  .filter((r) => r.view === 'columns').map((r) => r.table_name))].sort();

const sqlResult = (cols, rows) => ({ manifest: { schema: { columns: cols.map((name) => ({ name })) } }, result: { data_array: rows } });
const COLUMNS = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];

async function launchPlans(domains) {
  const rows = domains.map((tables, i) => {
    const plan = { plan_version: 1, plan_id: `p-${i + 1}`, session_id: 'S1', run_type: 'Discover', order: i + 1, domain: `D${i + 1}`, core_tables: tables, planned_at: '2026-12-23T10:00:00Z' };
    return { plan_id: plan.plan_id, session_id: 'S1', plan_json: JSON.stringify(plan), status: 'queued', job_run_id: null, owner: 'p@example.com', launch_json: '{}', updated_at: '2026-12-23T10:00:00Z' };
  });
  const ws = fakeWorkspace();
  const launched = [];
  const deps = {
    executeSql: async (_h, _t, _w, sql) => (/^\s*(UPDATE|CREATE)\b/i.test(sql) ? sqlResult(['num_affected_rows'], [['1']]) : sqlResult(COLUMNS, rows.map((r) => COLUMNS.map((c) => r[c] ?? null)))),
    sqlResultToObjects: (r) => { const cols = r.manifest.schema.columns.map((c) => c.name); return (r.result.data_array || []).map((v) => Object.fromEntries(cols.map((c, i) => [c, v[i]]))); },
    ensureTableColumns: async () => {},
    launchRun: async (_req, body) => {
      const p = body.params;
      launched.push(await snapshotForLaunch({ host: 'h', warehouseId: 'w', personToken: 't', scope: p['01_uc_metadata'], folder: '/Workspace/Users/p/out',
        session: p['14_session_id'], plan: planIdOf(p), executeSql: ws.executeSql, dbFetch: ws.dbFetch }));
      return { status: 200, body: { run_id: launched.length } };
    },
    readRun: async () => ({ ok: true, status: 200, data: {} }),
    cancelRun: async () => ({ ok: true }),
    now: () => new Date('2026-12-23T10:30:00Z'),
  };
  await createRunPlans(deps).tick({ inspireDatabase: 'c.s', warehouseId: 'w', reqFor: () => ({ headers: {} }) });
  return { ws, launched };
}

test('REQ-1598: the domain runs of one session each read a snapshot of their own tables; a later domain never overwrites an earlier one', async () => {
  const domains = [['cat.sch.a', 'cat.sch.b'], ['cat.sch.c', 'cat.sch.d']];
  const { ws, launched } = await launchPlans(domains);
  assert.equal(launched.length, domains.length);
  assert.equal(new Set(launched).size, domains.length);
  domains.forEach((d, i) => assert.deepEqual(tablesIn(ws.files.get(launched[i])), d.map((t) => t.split('.')[2])));
});

test('REQ-1598: a launch outside a run plan keeps the session-named snapshot', async () => {
  const ws = fakeWorkspace();
  const got = await snapshotForLaunch({ host: 'h', warehouseId: 'w', personToken: 't', scope: 'cat.sch.a', folder: '/Workspace/Users/p/out',
    session: '7200', plan: planIdOf({ '08_generation_instructions': 'own words' }), executeSql: ws.executeSql, dbFetch: ws.dbFetch });
  assert.equal(got, '/Workspace/Users/p/out/.inspire_snapshots/7200.jsonl.gz');
});

test('REQ-1598: the Discover launch names its snapshot by the run plan', () => {
  const server = fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8');
  assert.match(server, /snapshotForLaunch\(\{[^}]*session: params\['14_session_id'\], plan: planIdOf\(params\)/);
});
