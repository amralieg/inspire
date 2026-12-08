// c47 CUJ-A32: the planner names every run "pending-<n>", so a person's second plan had the same plan_id as the first and
// start/defer/cancel acted on the first plan's row. The launch gives each plan's runs ids of their own session.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const PERSON = 'l@example.com';
const COLUMNS = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];
const paramOf = (body, name) => ((body.parameters || []).find((p) => p.name === name) || {}).value;

function store() {
  const rows = [];
  const hook = (sql, body) => {
    if (!/__inspire_run_plans/.test(sql)) return null;
    if (/^\s*CREATE\s+TABLE/i.test(sql)) return S.sqlResult(['ok'], [['1']]);
    if (/^\s*INSERT\s+INTO/i.test(sql)) {
      for (let i = 0; paramOf(body, `plan_id${i}`) !== undefined; i += 1) {
        rows.push({ plan_id: paramOf(body, `plan_id${i}`), session_id: paramOf(body, `session_id${i}`), plan_json: paramOf(body, `plan_json${i}`), status: paramOf(body, `status${i}`),
          job_run_id: null, owner: paramOf(body, `owner${i}`), launch_json: paramOf(body, `launch_json${i}`) ?? '{}', updated_at: new Date().toISOString() });
      }
      return S.sqlResult(['num_affected_rows'], [['1']]);
    }
    if (/^\s*UPDATE\b/i.test(sql)) {
      const row = rows.find((r) => r.plan_id === paramOf(body, 'plan_id') && r.session_id === paramOf(body, 'session_id'));
      if (row) for (const key of ['status', 'job_run_id', 'launch_json']) { const v = paramOf(body, key); if (v !== undefined) row[key] = v; }
      return S.sqlResult(['num_affected_rows'], [[row ? '1' : '0']]);
    }
    if (/^\s*(SELECT|WITH)\b/i.test(sql)) return S.sqlResult(COLUMNS, rows.map((r) => COLUMNS.map((c) => r[c] ?? null)));
    return null;
  };
  return { rows, hook };
}
const launchBody = () => ({
  inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE,
  params: { '00_business_name': 'Example Co', '03_discovery_type': 'Standard Discovery', '15_operation': 'Discover Use Cases' },
  runs: [1, 2].map((n) => ({ selected: false, plan: { plan_version: 1, plan_id: `pending-${n}`, session_id: 'pending', run_type: 'Discover', order: n, domain: `Dom${n}`, core_tables: [`main.dom${n}.a`], planned_at: '2026-11-28T10:00:00Z' } })),
});

test('REQ-587a: two launched plans of one person get distinct plan ids, and cancel on the second plan\'s run leaves the first plan\'s row alone', async () => {
  S.reset({ managers: [PERSON], notebookPresent: true, notebookObjects: ['/Shared/inspire-test-app/dbx_inspire_ai_agent'] });
  const db = store();
  S.state.sqlHook = db.hook;
  const first = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, body: launchBody() });
  const second = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, body: launchBody() });
  assert.equal(first.status, 200, first.text);
  assert.equal(second.status, 200, second.text);
  assert.equal(new Set(db.rows.map((r) => r.plan_id)).size, 4, 'four runs, four plan ids');
  const target = db.rows.find((r) => r.session_id === second.data.session_id && r.plan_id.endsWith('-1'));
  const got = await S.request('POST', '/api/inspire/runplans/cancel', { person: PERSON, body: { inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE, planId: target.plan_id } });
  assert.equal(got.status, 200, got.text);
  assert.deepEqual(db.rows.map((r) => `${r.session_id === second.data.session_id ? 2 : 1}:${r.plan_id.slice(-1)}:${r.status}`).sort(), ['1:1:deferred', '1:2:deferred', '2:1:cancelled', '2:2:deferred']);
});
