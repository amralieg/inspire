// c43_queue REQ-804: a queued run can be moved up or later, or removed; the saved order decides the next pick and the running run keeps running.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const PERSON = 'l@example.com';
const SESSION = '5001';
const COLUMNS = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];
const planOf = (n, extra = {}) => ({ plan_version: 1, plan_id: `p-${n}`, session_id: SESSION, run_type: 'Discover', order: n, domain: `Dom${n}`, core_tables: [`main.dom${n}.a`], planned_at: '2026-11-28T10:00:00Z', ...extra });
const paramOf = (body, name) => ((body.parameters || []).find((p) => p.name === name) || {}).value;

function store() {
  const rows = [];
  const hook = (sql, body) => {
    if (!/__inspire_run_plans/.test(sql)) return null;
    if (/^\s*CREATE\s+TABLE/i.test(sql)) return S.sqlResult(['ok'], [['1']]);
    if (/^\s*INSERT\s+INTO/i.test(sql)) {
      for (let i = 0; paramOf(body, `plan_id${i}`) !== undefined; i += 1) {
        rows.push({ plan_id: paramOf(body, `plan_id${i}`), session_id: paramOf(body, `session_id${i}`), plan_json: paramOf(body, `plan_json${i}`), status: paramOf(body, `status${i}`), job_run_id: null, owner: paramOf(body, `owner${i}`), launch_json: paramOf(body, `launch_json${i}`) ?? '{}', updated_at: new Date().toISOString() });
      }
      return S.sqlResult(['num_affected_rows'], [['1']]);
    }
    if (/^\s*UPDATE\b/i.test(sql)) {
      const row = rows.find((r) => r.plan_id === paramOf(body, 'plan_id'));
      for (const key of ['status', 'job_run_id', 'launch_json', 'plan_json']) { const v = paramOf(body, key); if (row && v !== undefined) row[key] = v; }
      return S.sqlResult(['num_affected_rows'], [['1']]);
    }
    if (/^\s*(SELECT|WITH)\b/i.test(sql)) return S.sqlResult(COLUMNS, rows.map((r) => COLUMNS.map((c) => r[c] ?? null)));
    return null;
  };
  return { rows, hook };
}
function engine() {
  const db = store();
  const states = {};
  let next = 9000;
  const deps = {
    executeSql: async (_h, _t, _w, statement, parameters) => db.hook(statement, { parameters }),
    sqlResultToObjects: (r) => { const cols = r.manifest.schema.columns.map((c) => c.name); return (r.result.data_array || []).map((v) => Object.fromEntries(cols.map((c, i) => [c, v[i]]))); },
    ensureTableColumns: async () => {},
    launchRun: async () => { next += 1; return { status: 200, body: { run_id: String(next) } }; },
    readRun: async (_req, id) => ({ ok: true, status: 200, data: { state: states[id] || { life_cycle_state: 'RUNNING' } } }),
    cancelRun: async () => ({ ok: true }),
    now: () => new Date('2026-11-28T10:30:00Z'),
  };
  const ctx = (extra = {}) => ({ inspireDatabase: S.APP_DB, warehouseId: S.APP_WAREHOUSE, reqFor: () => ({ headers: {} }), owner: PERSON, params: {}, ...extra });
  const plans = require('../lib/runPlans').createRunPlans(deps);
  const status = () => Object.fromEntries(db.rows.map((r) => [r.plan_id, r.status]));
  const finish = (planId) => { states[db.rows.find((r) => r.plan_id === planId).job_run_id] = { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS' }; };
  return { db, plans, ctx, status, finish };
}
const launch = (e, runs) => e.plans.launch(e.ctx({ runs }));

const orderOf = (e) => e.db.rows.filter((r) => r.status === 'queued').map((r) => [JSON.parse(r.plan_json).order, r.plan_id]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

test('C43-Q1 move later and move up swap queued runs, persist the order, and leave the running run running', async () => {
  const e = engine();
  await launch(e, [{ plan: planOf(1) }, { plan: planOf(2) }, { plan: planOf(3) }, { plan: planOf(4) }]);
  assert.deepEqual(e.status(), { 'p-1': 'running', 'p-2': 'running', 'p-3': 'queued', 'p-4': 'queued' });
  const jobBefore = e.db.rows[0].job_run_id;
  await e.plans.move(e.ctx({ planId: 'p-3', direction: 'later' }));
  assert.deepEqual(orderOf(e), ['p-4', 'p-3']);
  await e.plans.move(e.ctx({ planId: 'p-3', direction: 'up' }));
  assert.deepEqual(orderOf(e), ['p-3', 'p-4']);
  await e.plans.move(e.ctx({ planId: 'p-4', direction: 'up' }));
  assert.deepEqual(orderOf(e), ['p-4', 'p-3']);
  assert.equal(e.status()['p-1'], 'running', 'the running run is untouched');
  assert.equal(e.db.rows[0].job_run_id, jobBefore);
  e.finish('p-1');
  await e.plans.tick(e.ctx());
  assert.deepEqual(e.status(), { 'p-1': 'done', 'p-2': 'running', 'p-3': 'queued', 'p-4': 'running' }, 'the next pick is the new first');
});

test('C43-Q2 remove from queue (defer) while a run runs keeps it running; move on a running run answers 409', async () => {
  const e = engine();
  await launch(e, [{ plan: planOf(1) }, { plan: planOf(2) }, { plan: planOf(3) }]);
  await e.plans.defer(e.ctx({ planId: 'p-3' }));
  assert.deepEqual(e.status(), { 'p-1': 'running', 'p-2': 'running', 'p-3': 'deferred' });
  await assert.rejects(() => e.plans.move(e.ctx({ planId: 'p-1', direction: 'up' })), (err) => err.statusCode === 409);
});
