// r8_runs_queue: runs start one after another; a queued run can be set to "Do not run" (deferred) and run later at its rank.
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
      for (const key of ['status', 'job_run_id', 'launch_json']) { const v = paramOf(body, key); if (row && v !== undefined) row[key] = v; }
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

test('R8-Q1 a launched run with no selected field is saved as queued', async () => {
  const e = engine();
  await launch(e, [{ plan: planOf(1) }, { plan: planOf(2) }, { plan: planOf(3) }]);
  assert.deepEqual(Object.values(e.status()).sort(), ['queued', 'running', 'running']);
  const d = engine();
  await launch(d, [{ plan: planOf(1) }, { selected: false, plan: planOf(2) }]);
  assert.deepEqual(d.status(), { 'p-1': 'running', 'p-2': 'deferred' });
});

test('R8-Q2 defer moves a queued run to deferred and advance does not start it', async () => {
  const e = engine();
  await launch(e, [1, 2, 3].map((n) => ({ selected: true, plan: planOf(n) })));
  assert.deepEqual(e.status(), { 'p-1': 'running', 'p-2': 'running', 'p-3': 'queued' });
  const got = await e.plans.defer(e.ctx({ planId: 'p-3' }));
  assert.equal(got.status, 'deferred');
  e.finish('p-1');
  await e.plans.tick(e.ctx());
  await e.plans.tick(e.ctx());
  assert.deepEqual(e.status(), { 'p-1': 'done', 'p-2': 'running', 'p-3': 'deferred' });
});

test('R8-Q3 defer on a running or done run answers 409', async () => {
  const e = engine();
  await launch(e, [1, 2].map((n) => ({ selected: true, plan: planOf(n) })));
  await assert.rejects(() => e.plans.defer(e.ctx({ planId: 'p-1' })), (err) => err.statusCode === 409 && /cannot be set to not run/.test(err.message));
  e.finish('p-1');
  await e.plans.tick(e.ctx());
  assert.equal(e.status()['p-1'], 'done');
  await assert.rejects(() => e.plans.defer(e.ctx({ planId: 'p-1' })), (err) => err.statusCode === 409);
});

test('R8-Q4 start on a deferred run puts it back in the queue', async () => {
  const e = engine();
  await launch(e, [1, 2, 3].map((n) => ({ selected: true, plan: planOf(n) })));
  await e.plans.defer(e.ctx({ planId: 'p-3' }));
  const got = await e.plans.start(e.ctx({ planId: 'p-3' }));
  assert.ok(['queued', 'running'].includes(got.status));
});

test('R8-Q5 list rows carry context_tables, subdomains and reason', async () => {
  const e = engine();
  await launch(e, [{ selected: true, plan: planOf(1, { context_tables: ['m.s.ctx'], subdomains: ['Billing Cycle'], reason: 'late payment use cases' }) }]);
  const [r] = await e.plans.list(e.ctx());
  assert.deepEqual(r.context_tables, ['m.s.ctx']);
  assert.deepEqual(r.subdomains, ['Billing Cycle']);
  assert.equal(r.reason, 'late payment use cases');
});

test('R8-Q11 only two runs run at a time, and a deferred run set to Run returns to its original rank', async () => {
  const e = engine();
  await launch(e, [1, 2, 3, 4].map((n) => ({ selected: true, plan: planOf(n) })));
  assert.deepEqual(Object.values(e.status()).filter((s) => s === 'running').length, 2);
  await e.plans.defer(e.ctx({ planId: 'p-3' }));
  await e.plans.start(e.ctx({ planId: 'p-3' }));
  e.finish('p-1');
  await e.plans.tick(e.ctx());
  assert.deepEqual(e.status(), { 'p-1': 'done', 'p-2': 'running', 'p-3': 'running', 'p-4': 'queued' });
});
