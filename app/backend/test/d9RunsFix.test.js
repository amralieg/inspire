// d9 acceptance (REQ-587 T-587-UI-09, T-587-A-06): fixes from REVIEW_d6 for app/backend/lib/runPlans.js. Written before the fixes; never edited after.
// Items: 1 progress done/total in list(); 2 missing_tables case-insensitive and cached; 4 the tick covers every (inspire_database, warehouse_id)
// recorded at launch; 5 bodyOf always sets 01_uc_metadata to the plan tables; 6 launch 429/502-504 keeps the run queued, other 4xx fails;
// 7 plan.advanced keys are limited to the notebook widget keys.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const PERSON = 'l@example.com';
const COLUMNS = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];
const planOf = (n, session = '5001', extra = {}) => ({
  plan_version: 1, plan_id: `p-${n}`, session_id: session, run_type: 'Discover', order: n, domain: `Dom${n}`,
  core_tables: [`main.dom${n}.a`, `main.dom${n}.b`], planned_at: '2026-11-28T10:00:00Z', ...extra,
});
const paramOf = (body, name) => ((body.parameters || []).find((p) => p.name === name) || {}).value;

// One in-memory __inspire_run_plans per inspire database (the statement names the database, so two databases keep two stores).
function stores() {
  const dbs = {};
  const rowsOf = (sql) => { const m = /`([^`]+)`\.`([^`]+)`\.`__inspire_run_plans`/.exec(sql); const key = m ? `${m[1]}.${m[2]}` : 'x'; return (dbs[key] = dbs[key] || []); };
  const hook = (sql, body) => {
    if (!/__inspire_run_plans/.test(sql)) return null;
    const rows = rowsOf(sql);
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
      if (row) for (const key of ['status', 'job_run_id']) { const v = paramOf(body, key); if (v !== undefined) row[key] = v; }
      return S.sqlResult(['num_affected_rows'], [[row ? '1' : '0']]);
    }
    if (/^\s*(SELECT|WITH)\b/i.test(sql)) return S.sqlResult(COLUMNS, rows.map((r) => COLUMNS.map((c) => r[c] ?? null)));
    return null;
  };
  return { dbs, hook };
}
function fakeDeps(db, { runStates = {}, launchAnswer = null, present = [] } = {}) {
  const launched = [];
  const statements = [];
  let next = 9000;
  const deps = {
    executeSql: async (_h, _t, warehouse, statement, parameters) => {
      statements.push({ warehouse, statement });
      if (/information_schema/.test(statement)) return S.sqlResult(['table_schema', 'table_name'], present.map((t) => t.split('.').slice(1)));
      return db.hook(statement, { parameters });
    },
    sqlResultToObjects: (r) => {
      const cols = r.manifest.schema.columns.map((c) => c.name);
      return (r.result.data_array || []).map((vals) => Object.fromEntries(cols.map((c, i) => [c, vals[i]])));
    },
    ensureTableColumns: async () => {},
    launchRun: async (_req, body) => {
      launched.push(body);
      const answer = launchAnswer ? await launchAnswer(body, launched.length) : null;
      if (answer) return answer;
      next += 1;
      return { status: 200, body: { run_id: String(next) } };
    },
    readRun: async (_req, runId) => ({ ok: true, status: 200, data: { state: runStates[runId] || { life_cycle_state: 'RUNNING' } } }),
    cancelRun: async () => ({ ok: true }),
    now: () => new Date(deps.clock),
    clock: '2026-11-28T10:30:00Z',
  };
  return { deps, launched, statements, runStates };
}
const mod = () => require('../lib/runPlans');
const CTX = (extra = {}) => ({ inspireDatabase: S.APP_DB, warehouseId: S.APP_WAREHOUSE, owner: PERSON, reqFor: () => ({ headers: {} }), ...extra });
const queued = (n, session = '5001', extra = {}) => ({ plan_id: `p-${n}`, session_id: session, plan_json: JSON.stringify(planOf(n, session, extra)), status: 'queued', owner: PERSON, launch_json: '{}', job_run_id: null, updated_at: '2026-11-28T10:00:00Z' });
const seed = (db, rows, key = S.APP_DB) => { db.dbs[key] = rows; };

test('T-587-UI-09 d9-1: list() gives a running run done and total next to its state, read from its step rows (synced by d13 from the "n of N" state_message)', async () => {
  const db = stores();
  seed(db, [{ ...queued(1), status: 'running', job_run_id: '801' }, { ...queued(2), status: 'running', job_run_id: '802' }]);
  const f = fakeDeps(db, { runStates: { 801: { life_cycle_state: 'RUNNING' }, 802: { life_cycle_state: 'RUNNING' } } });
  const run = f.deps.executeSql;
  f.deps.executeSql = async (h, t, w, statement, parameters) => {
    if (/__inspire_step/.test(statement)) {
      const cols = ['step_id', 'session_id', 'stage_name', 'status', 'plan_id', 'last_updated'];
      const rows = [['a', '5001', 'Discover', 'ended_success', 'p-1', '2026-11-28T10:01:00Z'], ['b', '5001', 'Score', 'running', 'p-1', '2026-11-28T10:02:00Z']];
      return S.sqlResult(cols, rows);
    }
    return run(h, t, w, statement, parameters);
  };
  const got = await mod().createRunPlans(f.deps).list(CTX());
  assert.equal(got[0].progress.life_cycle_state, 'RUNNING');
  assert.equal(got[0].progress.done, 1, 'done');
  assert.equal(got[0].progress.total, 2, 'total');
  assert.equal(got[1].progress.done, 0, 'no step rows means 0 of 0');
  assert.equal(got[1].progress.total, 0);
});

test('T-587-A-06 d9-2: a table the plan names in other letter case is not missing; a dropped one is (must-fail on the base)', async () => {
  const db = stores();
  seed(db, [{ ...queued(1, '5001', { core_tables: ['Main.Dom1.A', 'main.dom1.gone'] }), status: 'deferred' }]);
  const f = fakeDeps(db, { present: ['main.dom1.a'] });
  const got = await mod().createRunPlans(f.deps).list(CTX());
  assert.deepEqual(got[0].missing_tables, ['main.dom1.gone']);
});

test('T-587-A-06 d9-2: list() reads information_schema once per minute, not on every poll (must-fail on the base)', async () => {
  const db = stores();
  seed(db, [{ ...queued(1), status: 'deferred' }]);
  const f = fakeDeps(db, { present: ['main.dom1.a'] });
  const plans = mod().createRunPlans(f.deps);
  const reads = () => f.statements.filter((s) => /information_schema/.test(s.statement)).length;
  assert.deepEqual((await plans.list(CTX()))[0].missing_tables, ['main.dom1.b']);
  await plans.list(CTX());
  await plans.list(CTX());
  assert.equal(reads(), 1, 'three polls within a minute read information_schema once');
  f.deps.clock = '2026-11-28T10:32:00Z';
  await plans.list(CTX());
  assert.equal(reads(), 2, 'after the minute it reads again');
});

test('T-587-UI-09 d9-4: the tick covers every (inspire_database, warehouse_id) a launch recorded, not only the defaults (must-fail on the base)', async () => {
  const db = stores();
  const f = fakeDeps(db, { runStates: { 9001: { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS' }, 9004: { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS' } } });
  const plans = mod().createRunPlans(f.deps);
  const run = (n, session) => ({ selected: true, plan: planOf(n, session) });
  await plans.launch(CTX({ inspireDatabase: 'catx.schx', warehouseId: 'whx', runs: [run(1, '7001'), run(2, '7001'), run(3, '7001')] }));
  await plans.launch(CTX({ inspireDatabase: 'caty.schy', warehouseId: 'why', runs: [run(4, '7002'), run(5, '7002'), run(6, '7002')] }));
  const status = (key) => Object.fromEntries(db.dbs[key].map((r) => [r.plan_id, r.status]));
  assert.deepEqual(status('catx.schx'), { 'p-1': 'running', 'p-2': 'running', 'p-3': 'queued' });
  assert.deepEqual(status('caty.schy'), { 'p-4': 'running', 'p-5': 'running', 'p-6': 'queued' });
  assert.equal(typeof plans.tickAll, 'function', 'plans.tickAll({ reqFor, defaults }) ticks every recorded database and warehouse');
  await plans.tickAll({ reqFor: () => ({ headers: {} }), defaults: [{ inspireDatabase: S.APP_DB, warehouseId: S.APP_WAREHOUSE }] });
  assert.equal(status('catx.schx')['p-3'], 'running', 'the third run of the first database started');
  assert.equal(status('caty.schy')['p-6'], 'running', 'the third run of the second database started');
  assert.ok(f.statements.some((s) => s.warehouse === 'whx') && f.statements.some((s) => s.warehouse === 'why'), 'each database is read with its own warehouse');
});

test('T-587-UI-09 d9-5: the launch body always carries the run\'s plan tables in 01_uc_metadata (must-fail on the base)', async () => {
  const db = stores();
  seed(db, [{ ...queued(1), launch_json: JSON.stringify({ params: { '01_uc_metadata': 'main.other.x', '05_use_cases_quality': 'Good' } }) }]);
  const f = fakeDeps(db);
  await mod().createRunPlans(f.deps).tick(CTX());
  assert.equal(f.launched[0].params['01_uc_metadata'], 'main.dom1.a,main.dom1.b');
  assert.equal(f.launched[0].params['05_use_cases_quality'], 'Good', 'other saved settings stay');
});

test('T-587-UI-09 d9-6: a launch answered 429 or 502-504 stays queued and is retried; any other 4xx fails the run (must-fail on the base)', async () => {
  for (const code of [429, 502, 503, 504]) {
    const db = stores();
    seed(db, [queued(1)]);
    let calls = 0;
    const f = fakeDeps(db, { launchAnswer: async () => (++calls === 1 ? { status: code, body: { error: 'busy' } } : null) });
    const plans = mod().createRunPlans(f.deps);
    await plans.tick(CTX());
    assert.equal(db.dbs[S.APP_DB][0].status, 'queued', `${code} keeps the run queued`);
    await plans.tick(CTX());
    assert.equal(db.dbs[S.APP_DB][0].status, 'running', `${code}: the next tick launches it`);
  }
  for (const code of [400, 403, 404]) {
    const db = stores();
    seed(db, [queued(1)]);
    const f = fakeDeps(db, { launchAnswer: async () => ({ status: code, body: { error: 'no' } }) });
    await mod().createRunPlans(f.deps).tick(CTX());
    assert.equal(db.dbs[S.APP_DB][0].status, 'failed', `${code} fails the run`);
  }
  const db = stores();
  seed(db, [queued(1)]);
  const f = fakeDeps(db, { launchAnswer: async () => { throw Object.assign(new Error('busy'), { statusCode: 429 }); } });
  await mod().createRunPlans(f.deps).tick(CTX());
  assert.equal(db.dbs[S.APP_DB][0].status, 'queued', 'a thrown 429 keeps the run queued too');
});

test('T-587-UI-09 d9-7: plan.advanced keys are limited to the notebook widget keys (must-fail on the base)', async () => {
  const db = stores();
  seed(db, [queued(1, '5001', { advanced: { '05_use_cases_quality': 'Best', not_a_widget: 'x', '14_session_id': 'hijack', '02_inspire_database': 'evil.db', '08_generation_instructions': 'Be brief' } })]);
  const f = fakeDeps(db);
  await mod().createRunPlans(f.deps).tick(CTX());
  const p = f.launched[0].params;
  assert.equal(p['05_use_cases_quality'], 'Best', 'a widget key passes');
  assert.equal(p.not_a_widget, undefined, 'an unknown key is dropped');
  assert.equal(p['14_session_id'], '5001', 'the session id is the run\'s own');
  assert.notEqual(p['02_inspire_database'], 'evil.db', 'the database is not an Advanced value');
  assert.match(p['08_generation_instructions'], /Be brief/);
  assert.match(p['08_generation_instructions'], /- RUN PLAN: p-1$/);
});

test('RC7W-W2-07: a session whose runs all ended is finalized: done, or failed when any run failed; a session with a run still going is left alone', async () => {
  const db = stores();
  const sessionWrites = [];
  const f = fakeDeps(db, { runStates: { 9001: { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS' }, 9002: { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS' }, 9003: { life_cycle_state: 'TERMINATED', result_state: 'FAILED' } } });
  const run = f.deps.executeSql;
  f.deps.executeSql = async (h, t, w, statement, parameters) => {
    if (/__inspire_session`/.test(statement)) { sessionWrites.push({ statement, status: paramOf({ parameters }, 'status'), id: paramOf({ parameters }, 'session_id') }); return null; }
    return run(h, t, w, statement, parameters);
  };
  seed(db, [{ ...queued(1, '8001'), status: 'running', job_run_id: '9001' }, { ...queued(2, '8001'), status: 'running', job_run_id: '9002' },
    { ...queued(3, '8002'), status: 'running', job_run_id: '9003' }, { ...queued(4, '8002'), status: 'done' },
    { ...queued(5, '8003'), status: 'running', job_run_id: '9999' }, { ...queued(6, '8003'), status: 'done' }]);
  await mod().createRunPlans(f.deps).tick(CTX());
  assert.deepEqual(sessionWrites.map((w) => [w.id, w.status]), [['8001', 'done'], ['8002', 'failed']]);
  assert.match(sessionWrites[0].statement, /processing_status\) NOT IN \('done', 'failed', 'ready'\)/);
});
