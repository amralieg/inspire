// BUG-C52-MATCH-b: a Match or Discover job that dies in setup writes no step or report rows, so only the run plan row and the Databricks run say what happened.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const PERSON = 'l@example.com';
const COLUMNS = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];
const SESSION = '5001';
const paramOf = (body, name) => ((body.parameters || []).find((p) => p.name === name) || {}).value;
function store(initial) {
  const rows = initial.map((r) => ({ owner: PERSON, launch_json: '{}', ...r }));
  const hook = (sql, body) => {
    if (!/__inspire_run_plans/.test(sql)) return null;
    if (/^\s*CREATE\s+TABLE/i.test(sql)) return S.sqlResult(['ok'], [['1']]);
    if (/^\s*UPDATE\b/i.test(sql)) {
      const row = rows.find((r) => r.plan_id === paramOf(body, 'plan_id'));
      for (const key of ['status', 'job_run_id', 'launch_json']) { const v = paramOf(body, key); if (row && v !== undefined) row[key] = v; }
      return S.sqlResult(['num_affected_rows'], [['1']]);
    }
    if (/^\s*(SELECT|WITH)\b/i.test(sql)) return S.sqlResult(COLUMNS, rows.map((r) => COLUMNS.map((c) => r[c] ?? null)));
    return null;
  };
  return { rows, hook };
}
const plan = { plan_version: 1, plan_id: 'p-1', session_id: SESSION, run_type: 'Match', order: 1, domain: 'D', core_tables: ['main.d.a'], planned_at: '2026-11-28T10:00:00Z' };
const running = (extra) => ({ plan_id: 'p-1', session_id: SESSION, plan_json: JSON.stringify(plan), status: 'running', job_run_id: null, updated_at: '2026-11-28T10:00:00Z', ...extra });
function depsOf(db, state) {
  return {
    executeSql: async (_h, _t, _w, statement, parameters) => db.hook(statement, { parameters }),
    sqlResultToObjects: (r) => { const cols = r.manifest.schema.columns.map((c) => c.name); return (r.result.data_array || []).map((v) => Object.fromEntries(cols.map((c, i) => [c, v[i]]))); },
    ensureTableColumns: async () => {},
    launchRun: async () => ({ status: 500, body: { error: 'no launch expected' } }),
    readRun: async () => ({ ok: true, status: 200, data: { state } }),
    cancelRun: async () => ({ ok: true }),
    now: () => new Date('2026-11-28T10:30:00Z'),
  };
}
const CTX = { inspireDatabase: S.APP_DB, warehouseId: S.APP_WAREHOUSE, reqFor: () => ({ headers: {} }) };

test('BUG-C52-MATCH-b: a running plan row whose job run died is settled failed', async () => {
  const db = store([running({ job_run_id: '801' })]);
  const { createRunPlans } = require('../lib/runPlans');
  await createRunPlans(depsOf(db, { life_cycle_state: 'INTERNAL_ERROR', state_message: 'setup died' })).tick(CTX);
  assert.equal(db.rows[0].status, 'failed');
  assert.match(String(db.rows[0].launch_json), /setup died/, 'the platform words are kept as the reason');
});

test('BUG-C52-MATCH-b: a running plan row with no job_run_id past its start window is not shown running forever', async () => {
  const db = store([running()]);
  const { createRunPlans } = require('../lib/runPlans');
  await createRunPlans(depsOf(db, { life_cycle_state: 'RUNNING' })).tick(CTX);
  assert.notEqual(db.rows[0].status, 'running', 'a run that never got a job run id cannot stay running');
  assert.equal(db.rows[0].status, 'failed');
  assert.ok(JSON.parse(db.rows[0].launch_json).reason, 'the row says why');
});
