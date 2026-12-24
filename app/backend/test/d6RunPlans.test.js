// d6 lane acceptance (REQ-587 T-587-UI-08 plan half, T-587-UI-09): the run plan store (<inspire_db>.__inspire_run_plans) and the
// launcher queue (at most 2 running per session (REQ-587b, D-AMR-02), advanced by a backend tick with no browser, a failed or cancelled run frees its slot).
// The SQL store is modelled by a hook that reads only named parameters (plan_id, session_id, plan_json, status, job_run_id, owner, launch_json),
// so the test does not depend on how the statements are worded. Written by the d6 builder before the implementation; never edited after.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const PERSON = 'l@example.com';
const COLUMNS = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];
const SESSION = '5001';

const planOf = (n, extra = {}) => ({
  plan_version: 1, plan_id: `p-${n}`, session_id: SESSION, run_type: 'Discover', order: n, domain: `Dom${n}`,
  core_tables: [`main.dom${n}.a`, `main.dom${n}.b`], planned_at: '2026-11-28T10:00:00Z', ...extra,
});
const paramOf = (body, name) => ((body.parameters || []).find((p) => p.name === name) || {}).value;

// An in-memory __inspire_run_plans. Returns the hook and the rows.
function store(initial = []) {
  const rows = initial.map((r) => ({ job_run_id: null, owner: PERSON, launch_json: '{}', updated_at: '2026-11-28T10:00:00Z', ...r }));
  const hook = (sql, body) => {
    if (!/__inspire_run_plans/.test(sql)) return null;
    if (/^\s*CREATE\s+TABLE/i.test(sql)) return S.sqlResult(['ok'], [['1']]);
    if (/^\s*INSERT\s+INTO/i.test(sql)) {
      for (let i = 0; paramOf(body, `plan_id${i}`) !== undefined; i += 1) {
        rows.push({ plan_id: paramOf(body, `plan_id${i}`), session_id: paramOf(body, `session_id${i}`), plan_json: paramOf(body, `plan_json${i}`), status: paramOf(body, `status${i}`),
          job_run_id: null, owner: paramOf(body, `owner${i}`) ?? null, launch_json: paramOf(body, `launch_json${i}`) ?? '{}', updated_at: new Date().toISOString() });
      }
      return S.sqlResult(['num_affected_rows'], [['1']]);
    }
    if (/^\s*UPDATE\b/i.test(sql)) {
      const row = rows.find((r) => r.plan_id === paramOf(body, 'plan_id'));
      if (!row) return S.sqlResult(['num_affected_rows'], [['0']]);
      for (const key of ['status', 'job_run_id', 'launch_json']) { const v = paramOf(body, key); if (v !== undefined) row[key] = v; }
      row.updated_at = new Date().toISOString();
      return S.sqlResult(['num_affected_rows'], [['1']]);
    }
    if (/^\s*(SELECT|WITH)\b/i.test(sql)) return S.sqlResult(COLUMNS, rows.map((r) => COLUMNS.map((c) => r[c] ?? null)));
    return null;
  };
  return { rows, hook };
}
const row = (n, status, extra = {}) => ({ plan_id: `p-${n}`, session_id: SESSION, plan_json: JSON.stringify(planOf(n)), status, ...extra });

// ---- the queue, driven by the backend tick with no request in sight -----------------------------------------------------------

function fakeDeps(db, { runStates = {}, failLaunch = new Set(), launchMs = 0 } = {}) {
  const launched = [];
  const flight = { now: 0, max: 0 };
  const reqFor = [];
  let next = 9000;
  const sqlRows = (statement, parameters = []) => {
    const body = { parameters };
    const answer = db.hook(statement, body);
    return answer;
  };
  const deps = {
    executeSql: async (_h, _t, _w, statement, parameters) => sqlRows(statement, parameters),
    sqlResultToObjects: (r) => {
      const cols = r.manifest.schema.columns.map((c) => c.name);
      return (r.result.data_array || []).map((vals) => Object.fromEntries(cols.map((c, i) => [c, vals[i]])));
    },
    ensureTableColumns: async () => {},
    launchRun: async (req, body) => {
      const planLine = String(body.params['08_generation_instructions'] || '').split('\n').find((l) => l.startsWith('- RUN PLAN: ')) || '';
      const id = planLine.replace('- RUN PLAN: ', '');
      launched.push({ id, body });
      if (launchMs) { flight.now += 1; flight.max = Math.max(flight.max, flight.now); await new Promise((r) => setTimeout(r, launchMs)); flight.now -= 1; }
      if (failLaunch.has(id)) return { status: 500, body: { error: 'nope' } };
      next += 1;
      return { status: 200, body: { run_id: String(next) } };
    },
    readRun: async (_req, runId) => ({ ok: true, status: 200, data: { state: runStates[runId] || { life_cycle_state: 'RUNNING' } } }),
    cancelRun: async () => ({ ok: true }),
    now: () => new Date('2026-11-28T10:30:00Z'),
  };
  return { deps, launched, reqFor, runStates, flight };
}
const load = () => {
  let mod;
  try { mod = require('../lib/runPlans'); } catch (err) { assert.fail(`app/backend/lib/runPlans.js is missing: ${err.message}`); }
  assert.equal(typeof mod.createRunPlans, 'function', 'runPlans.js exports createRunPlans(deps)');
  return mod;
};
const CTX = (reqFor) => ({ inspireDatabase: S.APP_DB, warehouseId: S.APP_WAREHOUSE, reqFor });
const statusOf = (db) => Object.fromEntries(db.rows.map((r) => [r.plan_id, r.status]));

test('T-587-UI-09: a tick starts at most 2 queued runs of a session, in plan order, with no browser (must-fail on the base)', async () => {
  const db = store([row(1, 'queued'), row(2, 'queued'), row(3, 'queued'), row(4, 'queued')]);
  const f = fakeDeps(db);
  const plans = load().createRunPlans(f.deps);
  const asked = [];
  await plans.tick({ ...CTX((owner) => { asked.push(owner); return { headers: { 'x-forwarded-email': owner } }; }) });
  assert.deepEqual(statusOf(db), { 'p-1': 'running', 'p-2': 'running', 'p-3': 'queued', 'p-4': 'queued' });
  assert.deepEqual(f.launched.map((l) => l.id).sort(), ['p-1', 'p-2']);
  assert.ok(db.rows.filter((r) => r.status === 'running').every((r) => /^\d+$/.test(String(r.job_run_id))), 'job_run_id is set at launch');
  assert.ok(asked.includes(PERSON), 'the launch is made as the owner of the row, through reqFor, not through a browser request');
  await plans.tick(CTX(() => ({ headers: {} })));
  assert.equal(f.launched.length, 2, 'two running: nothing more starts');
});

test('RC6-DIS-02: the launch of a session takes one launch time, and the two runs launch together (must-fail on the base)', async () => {
  const db = store([row(1, 'queued'), row(2, 'queued')]);
  const f = fakeDeps(db, { launchMs: 300 });
  const t0 = Date.now();
  await load().createRunPlans(f.deps).tick(CTX(() => ({ headers: {} })));
  assert.equal(f.flight.max, 2, 'two launches are in flight at a time');
  assert.ok(Date.now() - t0 < 500, `one 300 ms launch took ${Date.now() - t0} ms`);
  assert.deepEqual(statusOf(db), { 'p-1': 'running', 'p-2': 'running' });
});

test('T-587-UI-09: a finished run frees its slot and the next queued run starts (must-fail on the base)', async () => {
  const db = store([row(1, 'running', { job_run_id: '801' }), row(2, 'queued'), row(3, 'queued'), row(4, 'queued')]);
  const f = fakeDeps(db, { runStates: { 801: { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS' } } });
  await load().createRunPlans(f.deps).tick(CTX(() => ({ headers: {} })));
  assert.deepEqual(statusOf(db), { 'p-1': 'done', 'p-2': 'running', 'p-3': 'running', 'p-4': 'queued' });
  assert.deepEqual(f.launched.map((l) => l.id).sort(), ['p-2', 'p-3']);
});

test('T-587-UI-09: a failed run and a cancelled run free their slots; a failed launch does not stall the queue (must-fail on the base)', async () => {
  const queuedAfter = (rest) => rest.map((n) => row(n, 'queued'));
  const failed = store([row(1, 'running', { job_run_id: '801' }), ...queuedAfter([3, 4, 5, 6])]);
  await load().createRunPlans(fakeDeps(failed, { runStates: { 801: { life_cycle_state: 'INTERNAL_ERROR', result_state: 'FAILED' } }, failLaunch: new Set(['p-3']) }).deps).tick(CTX(() => ({ headers: {} })));
  assert.deepEqual(statusOf(failed), { 'p-1': 'failed', 'p-3': 'failed', 'p-4': 'running', 'p-5': 'running', 'p-6': 'queued' }, 'a launch the App could not make is failed, the slot is refilled in the same tick');
  const cancelled = store([row(2, 'running', { job_run_id: '802' }), ...queuedAfter([4, 5, 6])]);
  await load().createRunPlans(fakeDeps(cancelled, { runStates: { 802: { life_cycle_state: 'TERMINATED', result_state: 'CANCELED' } } }).deps).tick(CTX(() => ({ headers: {} })));
  assert.deepEqual(statusOf(cancelled), { 'p-2': 'cancelled', 'p-4': 'running', 'p-5': 'running', 'p-6': 'queued' });
});

test('RC11D-S1-01: a run of 9 core tables launches with a job_run_id, and a refused launch leaves its plain reason on the run row and in the list', async () => {
  S.reset({ managers: [PERSON], notebookPresent: true, notebookObjects: ['/Shared/inspire-test-app/dbx_inspire_ai_agent'] });
  const big = store();
  S.state.sqlHook = big.hook;
  const body = LAUNCH_BODY();
  body.runs = [{ selected: true, plan: planOf(1, { core_tables: Array.from({ length: 9 }, (_, i) => `main.dom1.t${i}`) }) }];
  const got = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, body });
  assert.equal(got.status, 200, got.text);
  assert.ok(/^\d+$/.test(String(JSON.parse(got.text).runs[0].job_run_id)), 'the 9-table run has a job run id');

  const db = store([row(1, 'queued')]);
  const f = fakeDeps(db, { failLaunch: new Set(['p-1']) });
  const plans = load().createRunPlans(f.deps);
  await plans.tick(CTX(() => ({ headers: {} })));
  assert.equal(db.rows[0].status, 'failed');
  assert.match(String(db.rows[0].launch_json), /nope/, 'the refusal text is stored on the run row');
  const listed = await plans.list({ ...CTX(() => ({ headers: {} })), owner: PERSON });
  assert.match(String(listed[0].reason), /nope/, 'the Runs list carries the reason');
});

test('T-587-UI-09: the cap is 2 per session, not 2 overall (must-fail on the base)', async () => {
  const other = (n, status) => ({ ...row(n, status), session_id: '5002', plan_json: JSON.stringify(planOf(n, { session_id: '5002' })) });
  const db = store([row(1, 'running', { job_run_id: '801' }), row(2, 'queued'), row(3, 'queued'), other(7, 'queued'), other(8, 'queued'), other(9, 'queued')]);
  const f = fakeDeps(db);
  await load().createRunPlans(f.deps).tick(CTX(() => ({ headers: {} })));
  assert.deepEqual(statusOf(db), { 'p-1': 'running', 'p-2': 'running', 'p-3': 'queued', 'p-7': 'running', 'p-8': 'running', 'p-9': 'queued' });
});

test('T-587-UI-09: Start on a deferred run with 2 running sets Queued and launches nothing; with a free slot it runs (must-fail on the base)', async () => {
  const db = store([row(1, 'running', { job_run_id: '801' }), row(2, 'running', { job_run_id: '802' }), row(3, 'deferred')]);
  const f = fakeDeps(db);
  const plans = load().createRunPlans(f.deps);
  const got = await plans.start({ ...CTX(() => ({ headers: {} })), planId: 'p-3', owner: PERSON });
  assert.equal(got.status, 'queued');
  assert.equal(statusOf(db)['p-3'], 'queued');
  assert.equal(f.launched.length, 0);
  f.runStates[801] = { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS' };
  await plans.tick(CTX(() => ({ headers: {} })));
  assert.deepEqual(statusOf(db), { 'p-1': 'done', 'p-2': 'running', 'p-3': 'running' });

  const solo = store([row(4, 'deferred')]);
  const g = fakeDeps(solo);
  const answer = await load().createRunPlans(g.deps).start({ ...CTX(() => ({ headers: {} })), planId: 'p-4', owner: PERSON });
  assert.equal(answer.status, 'running');
  assert.equal(statusOf(solo)['p-4'], 'running');
});

test('T-587-UI-09: Start refuses a run that is not deferred and a run of someone else (must-fail on the base)', async () => {
  const db = store([row(1, 'running', { job_run_id: '801' }), { ...row(2, 'deferred'), owner: 'o@example.com' }]);
  const plans = load().createRunPlans(fakeDeps(db).deps);
  await assert.rejects(() => plans.start({ ...CTX(() => ({ headers: {} })), planId: 'p-1', owner: PERSON }), (e) => e.statusCode === 409);
  await assert.rejects(() => plans.start({ ...CTX(() => ({ headers: {} })), planId: 'p-2', owner: PERSON }), (e) => e.statusCode === 404);
  // REQ-608 runs#26: Run again on a failed run starts it again.
  const again = store([row(5, 'failed')]);
  assert.equal((await load().createRunPlans(fakeDeps(again).deps).start({ ...CTX(() => ({ headers: {} })), planId: 'p-5', owner: PERSON })).status, 'running');
});

test('T-587-UI-09: Cancel moves a deferred or queued run to cancelled and a running run is cancelled in Databricks too (must-fail on the base)', async () => {
  const db = store([row(1, 'deferred'), row(2, 'queued'), row(3, 'running', { job_run_id: '803' })]);
  const f = fakeDeps(db);
  const cancelled = [];
  f.deps.cancelRun = async (_req, runId) => { cancelled.push(String(runId)); return { ok: true }; };
  const plans = load().createRunPlans(f.deps);
  for (const id of ['p-1', 'p-2', 'p-3']) await plans.cancel({ ...CTX(() => ({ headers: {} })), planId: id, owner: PERSON });
  assert.deepEqual(statusOf(db), { 'p-1': 'cancelled', 'p-2': 'cancelled', 'p-3': 'cancelled' });
  assert.deepEqual(cancelled, ['803']);
});

// ---- the launch route: plan rows, the RUN PLAN line, nothing new in the job ---------------------------------------------------

const LAUNCH_BODY = (advanced = {}) => ({
  inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE,
  params: { '00_business_name': 'Example Co', '03_discovery_type': 'Standard Discovery', '15_operation': 'Discover Use Cases', '08_generation_instructions': 'Keep it short' },
  runs: [1, 2, 3, 4].map((n) => ({ selected: n <= 2, plan: planOf(n, n === 1 ? { advanced } : {}) })),
});

test('T-587-UI-08: launch writes one row per run, the first selected running, the next queued and deferred for the rest, with the RUN PLAN line and no new widget (must-fail on the base)', async () => {
  S.reset({ managers: [PERSON], notebookPresent: true, notebookObjects: ['/Shared/inspire-test-app/dbx_inspire_ai_agent'] });
  const db = store();
  S.state.sqlHook = db.hook;
  const got = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, body: LAUNCH_BODY({ '16_best_of_best_count': '7' }) });
  assert.equal(got.status, 200, got.text);
  const create = S.state.calls.map((c) => c.statement).find((s) => /CREATE\s+TABLE[\s\S]*__inspire_run_plans/i.test(s || '')) || '';
  for (const column of ['plan_id STRING', 'session_id STRING', 'plan_json STRING', 'status STRING', 'job_run_id BIGINT', 'updated_at TIMESTAMP']) {
    assert.ok(create.toLowerCase().includes(column.toLowerCase()), `the table has ${column}`);
  }
  assert.equal(db.rows.length, 4, 'one row per run');
  assert.deepEqual(statusOf(db), { 'p-1': 'running', 'p-2': 'running', 'p-3': 'deferred', 'p-4': 'deferred' });
  const { validatePlan } = load();
  for (const r of db.rows) {
    const plan = JSON.parse(r.plan_json);
    assert.deepEqual(validatePlan(plan), [], `plan_json of ${r.plan_id} validates against the schema`);
    assert.equal(plan.plan_id, r.plan_id);
  }
  assert.ok(db.rows.filter((r) => r.status === 'running').every((r) => /^\d+$/.test(String(r.job_run_id))), 'job_run_id set at launch');
  assert.ok(db.rows.filter((r) => r.status === 'deferred').every((r) => r.job_run_id == null), 'a deferred run has no job run');

  const jobs = Object.values(S.state.runJobs).map((j) => j.tasks.find((t) => t.notebook_task).notebook_task.base_parameters);
  assert.equal(jobs.length, 2, 'two runs run at a time');
  const { INSPIRE_NOTEBOOK_WIDGET_KEYS, INSPIRE_JOB_ONLY_PARAM_KEYS } = require('../lib/inspireJobParams');
  const KNOWN_KEYS = [...INSPIRE_NOTEBOOK_WIDGET_KEYS, ...INSPIRE_JOB_ONLY_PARAM_KEYS];
  for (const params of jobs) {
    assert.equal(params['14_session_id'], SESSION);
    const lines = String(params['08_generation_instructions']).split('\n').filter((l) => l.startsWith('- RUN PLAN: '));
    assert.equal(lines.length, 1, 'exactly one RUN PLAN line');
    assert.match(String(params['08_generation_instructions']), /Keep it short/, 'the person\'s own instructions stay');
    assert.ok(Object.keys(params).every((k) => KNOWN_KEYS.includes(k)), `no new widget: ${Object.keys(params).filter((k) => !KNOWN_KEYS.includes(k))}`);
    assert.ok(!JSON.stringify(params).includes('core_tables'), 'the plan is never sent inline');
    assert.ok(db.rows.some((r) => r.plan_id === lines[0].replace('- RUN PLAN: ', '')), 'the line names a stored plan');
  }
  const first = jobs.find((p) => p['08_generation_instructions'].includes('- RUN PLAN: p-1'));
  assert.equal(first['16_best_of_best_count'], '7', 'the Advanced option reaches the job under its widget key');
  assert.equal(JSON.parse(db.rows[0].plan_json).advanced['16_best_of_best_count'], '7', 'and sits in plan.advanced with that key');
  for (const job of Object.values(S.state.runJobs)) assert.ok(!Object.entries(job.tags || {}).some(([k, v]) => /plan/i.test(`${k}=${v}`)), 'no plan tag');
});

test('RC5-DIS-01: a 17-run launch writes its plan rows in one statement before any job starts', async () => {
  S.reset({ managers: [PERSON], notebookPresent: true, notebookObjects: ['/Shared/inspire-test-app/dbx_inspire_ai_agent'] });
  const db = store();
  S.state.sqlHook = db.hook;
  const body = LAUNCH_BODY();
  body.runs = Array.from({ length: 17 }, (_, i) => ({ selected: i < 2, plan: planOf(i + 1) }));
  const got = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, body });
  assert.equal(got.status, 200, got.text);
  assert.equal(db.rows.length, 17);
  const inserts = S.state.calls.filter((c) => /^\s*INSERT\s+INTO[\s\S]*__inspire_run_plans/i.test(c.statement || ''));
  assert.equal(inserts.length, 1, 'one INSERT for all 17 rows');
  assert.ok(Object.keys(S.state.runJobs).length >= 1);
});

test('RC5-DIS-02: job_run_id is the job run id run-now returned', async () => {
  S.reset({ managers: [PERSON], notebookPresent: true, notebookObjects: ['/Shared/inspire-test-app/dbx_inspire_ai_agent'] });
  const db = store();
  S.state.sqlHook = db.hook;
  const got = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, body: LAUNCH_BODY() });
  assert.equal(got.status, 200, got.text);
  const returned = JSON.parse(got.text).runs.filter((r) => r.job_run_id != null).map((r) => String(r.job_run_id));
  assert.equal(returned.length, 2);
  assert.deepEqual(db.rows.filter((r) => r.status === 'running').map((r) => String(r.job_run_id)).sort(), returned.sort());
});

test('T-587-UI-08: a schema-invalid plan is refused and nothing is stored or launched (must-fail on the base)', async () => {
  S.reset({ managers: [PERSON], notebookPresent: true, notebookObjects: ['/Shared/inspire-test-app/dbx_inspire_ai_agent'] });
  const db = store();
  S.state.sqlHook = db.hook;
  const body = LAUNCH_BODY();
  delete body.runs[1].plan.core_tables;
  const got = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, body });
  assert.equal(got.status, 400, got.text);
  assert.equal(db.rows.length, 0);
  assert.equal(Object.keys(S.state.runJobs).length, 0);
});

test('RC3-W2b-01: the wizard launch body (session pending, one selected, three deferred) answers 200 with one session id', async () => {
  S.reset({ managers: [PERSON], notebookPresent: true, notebookObjects: ['/Shared/inspire-test-app/dbx_inspire_ai_agent'] });
  const db = store();
  S.state.sqlHook = db.hook;
  const body = LAUNCH_BODY();
  body.runs = body.runs.map((r, i) => ({ selected: i === 0, plan: { ...r.plan, session_id: 'pending' } }));
  const got = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, body });
  assert.equal(got.status, 200, got.text);
  assert.equal(new Set(db.rows.map((r) => r.session_id)).size, 1, 'one session id');
  assert.notEqual(db.rows[0].session_id, 'pending');
  assert.deepEqual(db.rows.map((r) => r.status), ['running', 'deferred', 'deferred', 'deferred']);
});

test('RC7W-W2-09: launching a Match plan writes its typed use cases to __inspire_match_input so the Monitor boxes exist', async () => {
  S.reset({ managers: [PERSON], notebookPresent: true, notebookObjects: ['/Shared/inspire-test-app/dbx_inspire_ai_agent'] });
  const db = store();
  const inputs = [];
  S.state.sqlHook = (sql, body) => { if (/INSERT\s+INTO[^(]*__inspire_match_input/i.test(sql)) { inputs.push(body); return S.sqlResult(['ok'], [['1']]); } return db.hook(sql, body); };
  const body = LAUNCH_BODY();
  body.params['15_operation'] = 'Match Use Cases';
  body.runs = body.runs.slice(0, 1).map((r) => ({ selected: true, plan: { ...r.plan, run_type: 'Match', user_use_cases: [{ ref: '1', text: 'Forecast weekly demand' }, { ref: '2', text: 'Reduce churn' }] } }));
  const got = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, body });
  assert.equal(got.status, 200, got.text);
  assert.equal(inputs.length, 1, 'one insert of the typed use cases');
  assert.deepEqual(['n0', 'n1'].map((n) => paramOf(inputs[0], n)), ['Forecast weekly demand', 'Reduce churn']);
});

test('REQ-1575: a Match plan whose use cases carry default refs (uc1, uc2) still writes numbered rows to __inspire_match_input', async () => {
  S.reset({ managers: [PERSON], notebookPresent: true, notebookObjects: ['/Shared/inspire-test-app/dbx_inspire_ai_agent'] });
  const db = store();
  const inputs = [];
  S.state.sqlHook = (sql, body) => { if (/INSERT\s+INTO[^(]*__inspire_match_input/i.test(sql)) { inputs.push(sql); return S.sqlResult(['ok'], [['1']]); } return db.hook(sql, body); };
  const body = LAUNCH_BODY();
  body.params['15_operation'] = 'Match Use Cases';
  body.runs = body.runs.slice(0, 1).map((r) => ({ selected: true, plan: { ...r.plan, run_type: 'Match', user_use_cases: [{ ref: 'uc1', text: 'Forecast weekly demand' }, { ref: 'uc2', text: 'Reduce churn' }, { ref: 'uc3', text: 'Price tiers' }] } }));
  const got = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, body });
  assert.equal(got.status, 200, got.text);
  assert.equal(inputs.length, 1, 'one insert of the typed use cases');
  assert.match(inputs[0], /VALUES \(CAST\(:session_id AS BIGINT\), 1, :n0, :d0, current_timestamp\(\)\), \(CAST\(:session_id AS BIGINT\), 2, :n1, :d1, current_timestamp\(\)\), \(CAST\(:session_id AS BIGINT\), 3, :n2/);
});

test('RC3-W2b-01: a run with no plan, or a plan with no plan_id, is a 400 with a plain message, never a 500', async () => {
  S.reset({ managers: [PERSON], notebookPresent: true, notebookObjects: ['/Shared/inspire-test-app/dbx_inspire_ai_agent'] });
  const db = store();
  S.state.sqlHook = db.hook;
  for (const bad of [{ selected: true }, null, { selected: true, plan: null }, { selected: true, plan: { ...planOf(1), plan_id: undefined } }]) {
    const body = LAUNCH_BODY();
    body.runs[1] = bad;
    const got = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, body });
    assert.equal(got.status, 400, got.text);
    assert.doesNotMatch(got.text, /Cannot read properties/);
  }
  assert.equal(db.rows.length, 0);
});

test('T-587-UI-08: the shipped schema is the agreed draft', async () => {
  const file = path.join(__dirname, '..', '..', 'shared', 'run_plan.schema.json');
  assert.ok(fs.existsSync(file), 'app/shared/run_plan.schema.json exists');
  assert.equal(JSON.parse(fs.readFileSync(file, 'utf8')).$id, 'inspire/run_plan.schema.json');
});

test('T-587-UI-09: GET lists the session\'s runs with state and progress, and the routes have a policy (must-fail on the base)', async () => {
  S.reset({ managers: [PERSON], runStates: { 801: { life_cycle_state: 'RUNNING' } } });
  const db = store([row(1, 'running', { job_run_id: '801' }), row(2, 'queued'), row(3, 'deferred')]);
  S.state.sqlHook = db.hook;
  const got = await S.request('GET', `/api/inspire/runplans?inspire_database=${S.APP_DB}&warehouse_id=${S.APP_WAREHOUSE}`, { person: PERSON });
  assert.equal(got.status, 200, got.text);
  assert.deepEqual(got.data.runs.map((r) => [r.plan_id, r.status]), [['p-1', 'running'], ['p-2', 'queued'], ['p-3', 'deferred']]);
  assert.equal(got.data.runs[0].job_run_id, '801');
  assert.ok(got.data.runs[0].progress && typeof got.data.runs[0].progress === 'object', 'a running run carries progress');
  assert.equal(got.data.runs[2].domain, 'Dom3');
  const { registeredRoutes } = require('../server');
  for (const key of ['GET /api/inspire/runplans', 'POST /api/inspire/runplans/launch', 'POST /api/inspire/runplans/start', 'POST /api/inspire/runplans/cancel', 'POST /api/inspire/runplans/tick']) {
    assert.ok(require('../lib/routePolicy').ROUTE_POLICY[key], `${key} has a route policy`);
    assert.ok([...registeredRoutes()].some((r) => String(r).includes(key.split(' ')[1])), `${key} is registered`);
  }
});

test('RC11K5-K01-04: a status write names its own session as well as its plan_id, so one launch never rewrites another session\'s row', async () => {
  const db = store([row(1, 'queued'), row(1, 'queued', { session_id: '5002' })]);
  const f = fakeDeps(db);
  const writes = [];
  const run = f.deps.executeSql;
  f.deps.executeSql = async (h, t, w, statement, parameters) => { if (/^\s*UPDATE\b/i.test(statement)) writes.push({ statement, parameters }); return run(h, t, w, statement, parameters); };
  await load().createRunPlans(f.deps).tick(CTX(() => ({ headers: {} })));
  assert.ok(writes.length > 0, 'a status write happened');
  for (const w of writes) {
    assert.match(w.statement, /WHERE plan_id = :plan_id AND session_id = :session_id/);
    assert.ok(['5001', '5002'].includes((w.parameters.find((p) => p.name === 'session_id') || {}).value), 'the write carries its session id');
  }
});

test('RC11K5-K01-05: the runs list names each run\'s business (the session name saved with the launch), so rows of different sessions differ', async () => {
  S.reset({ managers: [PERSON], runStates: {} });
  const launch = (name) => ({ launch_json: JSON.stringify({ params: { '00_business_name': name } }) });
  const db = store([row(1, 'deferred', launch('Acme Fleet')), row(2, 'deferred', { ...launch('Beta Retail'), session_id: '5002' })]);
  S.state.sqlHook = db.hook;
  const got = await S.request('GET', `/api/inspire/runplans?inspire_database=${S.APP_DB}&warehouse_id=${S.APP_WAREHOUSE}`, { person: PERSON });
  assert.equal(got.status, 200, got.text);
  assert.deepEqual(got.data.runs.map((r) => r.business_name).sort(), ['Acme Fleet', 'Beta Retail']);
});

test('RC7W-W2-08: a run launched with no sign-in of the person (the App timer) stays queued, not failed, and the person\'s next poll launches it', async () => {
  S.reset({ managers: [PERSON], notebookPresent: true, notebookObjects: ['/Shared/inspire-test-app/dbx_inspire_ai_agent'] });
  const db = store();
  S.state.sqlHook = db.hook;
  const body = LAUNCH_BODY();
  body.runs = body.runs.slice(0, 1);
  const first = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, userToken: false, body });
  assert.equal(first.status, 200, first.text);
  assert.deepEqual(statusOf(db), { 'p-1': 'queued' }, 'no sign-in: the run waits, it is not failed with the sign-in reason');
  const listed = await S.request('GET', `/api/inspire/runplans?inspire_database=${S.APP_DB}&warehouse_id=${S.APP_WAREHOUSE}&advance=1`, { person: PERSON });
  assert.equal(listed.status, 200, listed.text);
  assert.deepEqual(statusOf(db), { 'p-1': 'running' }, 'the person\'s own poll launches it');
});


test('C94-REVIEW-CONSOLE-ERRS: GET runplans with a DELTA_TABLE_NOT_FOUND plan store lists no runs (must-fail on faef82ba2)', async () => {
  S.reset({ managers: [PERSON] });
  S.state.sqlHook = () => ({ statement_id: 's1', status: { state: 'FAILED', error: { message: '[DELTA_TABLE_NOT_FOUND] Delta table `main`.`inspire`.`t` doesn\'t exist.' } } });
  const got = await S.request('GET', `/api/inspire/runplans?inspire_database=${S.APP_DB}&warehouse_id=${S.APP_WAREHOUSE}`, { person: PERSON });
  assert.equal(got.status, 200, got.text);
  assert.deepEqual(got.data.runs, []);
});

// REQ-171: the wizard sends the whole Table Scope with the launch; each planned run reads its own tables, so each run's job carries the
// filters of its own tables only (and the use case label), never a filter on a table that run does not read.
test('REQ-171: each planned run gets the row filters of its own tables and the label, and the launch is not refused (must-fail on the base)', async () => {
  S.reset({ managers: [PERSON], notebookPresent: true, notebookObjects: ['/Shared/inspire-test-app/dbx_inspire_ai_agent'] });
  const db = store();
  S.state.sqlHook = db.hook;
  const scope = { use_case_label: 'q171c', 'main.dom1.a': { columns: ['id', 'region'], rows: [{ column: 'region', op: '!=', values: ['Nowhere'] }] },
    'main.dom2.b': { columns: ['id', 'kind'], rows: [{ column: 'kind', op: '=', values: ['x'] }] } };
  const body = LAUNCH_BODY();
  body.params['17_table_scope'] = JSON.stringify(scope);
  const got = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, body });
  assert.equal(got.status, 200, got.text);
  assert.deepEqual(statusOf(db), { 'p-1': 'running', 'p-2': 'running', 'p-3': 'deferred', 'p-4': 'deferred' }, 'both selected runs started');
  const jobs = Object.values(S.state.runJobs).map((j) => j.tasks.find((t) => t.notebook_task).notebook_task.base_parameters);
  const of = (id) => JSON.parse(jobs.find((p) => p['08_generation_instructions'].includes(`- RUN PLAN: ${id}`))['17_table_scope']);
  assert.deepEqual(of('p-1'), { use_case_label: 'q171c', 'main.dom1.a': scope['main.dom1.a'] });
  assert.deepEqual(of('p-2'), { use_case_label: 'q171c', 'main.dom2.b': scope['main.dom2.b'] });
});

// REQ-578: two Apps share one __inspire_run_plans table (every scratch App of a workspace points at the same inspire database), and each App's timer launches the queued rows
// it reads. Reading 'queued' and launching was not atomic, so one Start made two job runs of one session and plan; both wrote the same staging table of the match tracking swap
// and the run failed. The launcher now claims the row (queued -> running, one conditional write) and only the claimant launches.
test('REQ-578: two Apps ticking one run plan table launch a queued run once', async () => {
  const db = store([row(1, 'queued')]);
  const claimAware = (sql, body) => {
    if (/^\s*UPDATE\b/i.test(sql) && /AND status = 'queued'/.test(sql)) {
      const hit = db.rows.find((r) => r.plan_id === paramOf(body, 'plan_id') && r.status === 'queued');
      if (!hit) return S.sqlResult(['num_affected_rows'], [['0']]);
      hit.status = 'running';
      return S.sqlResult(['num_affected_rows'], [['1']]);
    }
    return db.hook(sql, body);
  };
  const one = fakeDeps({ hook: claimAware, rows: db.rows }, { launchMs: 100 });
  const two = fakeDeps({ hook: claimAware, rows: db.rows }, { launchMs: 100 });
  const { createRunPlans } = load();
  await Promise.all([createRunPlans(one.deps).tick(CTX(() => ({ headers: {} }))), createRunPlans(two.deps).tick(CTX(() => ({ headers: {} })))]);
  assert.equal(one.launched.length + two.launched.length, 1, 'one job run for one plan, whichever App ticked first');
  assert.equal(db.rows[0].status, 'running');
  assert.ok(/^\d+$/.test(String(db.rows[0].job_run_id)), 'the claimant wrote the job run id');
});

test('REQ-578: a busy platform hands the claimed run back to the queue', async () => {
  const db = store([row(1, 'queued')]);
  const f = fakeDeps(db);
  f.deps.launchRun = async () => ({ status: 503, body: { error: 'busy' } });
  await load().createRunPlans(f.deps).tick(CTX(() => ({ headers: {} })));
  assert.equal(db.rows[0].status, 'queued', 'a busy launch stays queued for the next tick');
});
