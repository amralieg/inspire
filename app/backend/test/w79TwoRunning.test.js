// W79 REQ-587b (owner decision): two Discover jobs run at once per session; the rest queue in plan order. New file; the older one-at-a-time tests are listed as contradictions, not edited.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');
const { createRunPlans, MAX_RUNNING } = require('../lib/runPlans');

test.after(() => S.stopServer());

const PERSON = 'l@example.com';
const COLUMNS = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];
const planOf = (n, session) => ({ plan_version: 1, plan_id: `p-${n}`, session_id: session, run_type: 'Discover', order: n, domain: `Dom${n}`, core_tables: [`main.d${n}.a`], planned_at: '2026-11-28T10:00:00Z' });
const row = (n, status, extra = {}, session = '5001') => ({ plan_id: `p-${n}`, session_id: session, plan_json: JSON.stringify(planOf(n, session)), status, job_run_id: null, owner: PERSON, launch_json: '{}', updated_at: '2026-11-28T10:00:00Z', ...extra });
const param = (parameters, name) => ((parameters || []).find((p) => p.name === name) || {}).value;

function engine(rows, runStates = {}) {
  const launched = [];
  let next = 9000;
  const deps = {
    executeSql: async (_h, _t, _w, sql, parameters) => {
      if (/^\s*UPDATE\b/i.test(sql)) {
        const r = rows.find((x) => x.plan_id === param(parameters, 'plan_id'));
        for (const k of ['status', 'job_run_id', 'launch_json']) { const v = param(parameters, k); if (r && v !== undefined) r[k] = v; }
        return S.sqlResult(['num_affected_rows'], [['1']]);
      }
      if (/^\s*(SELECT|WITH)\b/i.test(sql) && /__inspire_run_plans/.test(sql)) return S.sqlResult(COLUMNS, rows.map((r) => COLUMNS.map((c) => r[c] ?? null)));
      return S.sqlResult(['ok'], [['1']]);
    },
    sqlResultToObjects: (r) => {
      const cols = r.manifest.schema.columns.map((c) => c.name);
      return (r.result.data_array || []).map((vals) => Object.fromEntries(cols.map((c, i) => [c, vals[i]])));
    },
    ensureTableColumns: async () => {},
    launchRun: async (_req, body) => {
      launched.push(String(body.params['08_generation_instructions']).split('- RUN PLAN: ')[1].split('\n')[0]);
      next += 1;
      return { status: 200, body: { run_id: String(next) } };
    },
    readRun: async (_req, id) => ({ ok: true, status: 200, data: { state: runStates[id] || { life_cycle_state: 'RUNNING' } } }),
    cancelRun: async () => ({ ok: true }),
    now: () => new Date('2026-11-28T10:30:00Z'),
  };
  const ctx = { inspireDatabase: S.APP_DB, warehouseId: S.APP_WAREHOUSE, reqFor: () => ({ headers: {} }) };
  const status = () => Object.fromEntries(rows.map((r) => [r.plan_id, r.status]));
  return { plans: createRunPlans(deps), ctx, launched, status };
}

test('W79-1 the single cap is 2', () => assert.equal(MAX_RUNNING, 2));

test('W79-2 a tick starts two queued runs in plan order and the rest wait; a second tick adds nothing', async () => {
  const e = engine([row(1, 'queued'), row(2, 'queued'), row(3, 'queued'), row(4, 'queued')]);
  await e.plans.tick(e.ctx);
  assert.deepEqual(e.status(), { 'p-1': 'running', 'p-2': 'running', 'p-3': 'queued', 'p-4': 'queued' });
  await e.plans.tick(e.ctx);
  assert.deepEqual(e.launched.sort(), ['p-1', 'p-2']);
});

test('W79-3 one running run finishing frees one slot: the next queued run starts, two run again', async () => {
  const rows = [row(1, 'running', { job_run_id: '801' }), row(2, 'running', { job_run_id: '802' }), row(3, 'queued'), row(4, 'queued')];
  const e = engine(rows, { 801: { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS' } });
  await e.plans.tick(e.ctx);
  assert.deepEqual(e.status(), { 'p-1': 'done', 'p-2': 'running', 'p-3': 'running', 'p-4': 'queued' });
  assert.deepEqual(e.launched, ['p-3']);
});

test('W79-4 the list shows two running and the queue in order; Start with 2 running queues, with 1 running it runs; the cap is per session', async () => {
  const rows = [row(1, 'running', { job_run_id: '801' }), row(2, 'running', { job_run_id: '802' }), row(3, 'queued'), row(4, 'deferred'),
    row(7, 'queued', {}, '5002'), row(8, 'queued', {}, '5002'), row(9, 'queued', {}, '5002')];
  const e = engine(rows);
  const listed = await e.plans.list({ ...e.ctx, owner: PERSON, sessionId: '5001' });
  assert.equal(listed.filter((r) => r.status === 'running').length, 2);
  assert.deepEqual(listed.filter((r) => r.status === 'queued').map((r) => r.plan_id), ['p-3']);
  const got = await e.plans.start({ ...e.ctx, planId: 'p-4', owner: PERSON });
  assert.equal(got.status, 'queued');
  assert.equal(e.status()['p-4'], 'queued');
  rows[0].status = 'done';
  const again = await e.plans.start({ ...e.ctx, planId: 'p-4', owner: PERSON }).catch((err) => err);
  assert.equal(again.statusCode, 409, 'p-4 is already queued, so it cannot be started again');
  await e.plans.tick(e.ctx);
  assert.equal(e.status()['p-3'], 'running', 'the freed slot goes to the first queued run');
  assert.equal(e.status()['p-4'], 'queued');
  assert.equal(e.status()['p-7'], 'running', 'the other session started two of its own, whatever the first session runs');
  assert.equal(e.status()['p-8'], 'running');
  assert.equal(e.status()['p-9'], 'queued');
});
