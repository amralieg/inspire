// REQ-806 (w78): a run Databricks has ended never reads 'running'. The run plan list settles it from the job run state (no wait for the
// timer), failed with the platform's words; a session row left mid-run by a run that ended well reads failed with a plain reason.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');
const { createRunPlans } = require('../lib/runPlans');

test.after(() => S.stopServer());

const PERSON = 'l@example.com';
const PLAN_COLUMNS = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];
const val = (body, name) => ((body.parameters || []).find((p) => p.name === name) || {}).value;

function plansWorld(runState) {
  const rows = [{ plan_id: 'p-1', session_id: '5001', plan_json: JSON.stringify({ plan_version: 1, plan_id: 'p-1', session_id: '5001', run_type: 'Discover', order: 1, domain: 'D', core_tables: ['c.s.a'] }),
    status: 'running', job_run_id: '801', owner: PERSON, launch_json: '{}', updated_at: '2026-11-28T10:00:00Z' }];
  const executeSql = async (_h, _t, _w, statement, parameters = []) => {
    if (!/__inspire_run_plans/.test(statement)) return S.sqlResult(['x'], []);
    if (/^\s*UPDATE\b/i.test(statement)) {
      for (const k of ['status', 'launch_json']) { const v = val({ parameters }, k); if (v !== undefined) rows[0][k] = v; }
      return S.sqlResult(['num_affected_rows'], [['1']]);
    }
    if (/^\s*(SELECT|WITH)\b/i.test(statement)) return S.sqlResult(PLAN_COLUMNS, rows.map((r) => PLAN_COLUMNS.map((c) => r[c] ?? null)));
    return S.sqlResult(['ok'], [['1']]);
  };
  const deps = {
    executeSql,
    sqlResultToObjects: (r) => { const cols = r.manifest.schema.columns.map((c) => c.name); return (r.result.data_array || []).map((v) => Object.fromEntries(cols.map((c, i) => [c, v[i]]))); },
    ensureTableColumns: async () => {},
    launchRun: async () => ({ status: 200, body: { run_id: '1' } }),
    readRun: async () => ({ ok: true, status: 200, data: { state: runState } }),
    cancelRun: async () => ({ ok: true }),
    now: () => new Date('2026-11-28T10:30:00Z'),
  };
  return { rows, plans: createRunPlans(deps), ctx: { inspireDatabase: S.APP_DB, warehouseId: S.APP_WAREHOUSE, owner: PERSON, reqFor: () => ({}) } };
}

test('a killed Discover run reads failed with the platform message at the list read, with no tick', async () => {
  const w = plansWorld({ life_cycle_state: 'INTERNAL_ERROR', result_state: 'FAILED', state_message: 'Cluster was terminated: lost' });
  const [run] = await w.plans.list(w.ctx);
  assert.equal(run.status, 'failed');
  assert.equal(run.reason, 'Cluster was terminated: lost');
  assert.equal(w.rows[0].status, 'failed', 'the stored row is settled too');
});

test('a cancelled run reads cancelled; a run still running stays running', async () => {
  const cancelled = plansWorld({ life_cycle_state: 'TERMINATED', result_state: 'CANCELED', state_message: '' });
  assert.equal((await cancelled.plans.list(cancelled.ctx))[0].status, 'cancelled');
  const live = plansWorld({ life_cycle_state: 'RUNNING' });
  assert.equal((await live.plans.list(live.ctx))[0].status, 'running');
});

const COLUMNS = ['session_id', 'processing_status', 'completed_percent', 'create_at', 'last_updated', 'completed_on', 'inspire_json', 'results_json', 'business_name'];
test('a session left mid-run by a run that ended well reads failed with a plain reason', async () => {
  const SESSION = '9801';
  S.reset({ notebookPresent: true, runStates: {}, sessionLaunchers: { [SESSION]: PERSON } });
  S.state.sqlHook = (sql) => {
    if (/FROM `main`\.`inspire`\.`__inspire_session`/.test(sql) && /SELECT session_id, processing_status/.test(sql)) return S.sqlResult(COLUMNS, [[SESSION, 'running', '40', null, null, null, null, null, 'Acme']]);
    if (/run_type NOT IN/.test(sql)) return S.sqlResult(['run_id'], [['7801']]);
    return null;
  };
  S.state.respond = (u) => (u.pathname === '/api/2.1/jobs/runs/get' ? { data: { run_id: 7801, state: { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS', state_message: '' }, tasks: [] } } : null);
  const got = await S.request('GET', `/api/inspire/session?inspire_database=${S.APP_DB}&warehouse_id=wh1&session_id=${SESSION}`, { person: PERSON });
  assert.equal(got.status, 200, got.text.slice(0, 300));
  assert.equal(got.data.session.processing_status, 'failed');
  assert.equal(got.data.session.results_json.run_message, 'The run ended without saving its results.');
});

// INS-AMR-28 (b317): the start-of-run placeholder row reads 'running' (it used to read 'done', which skipped this lookup for the whole run).
test('a just-started session row (running, 1%, no completed_on) is checked against its run and stays running while the run lives', async () => {
  const SESSION = '9802';
  S.reset({ notebookPresent: true, runStates: {}, sessionLaunchers: { [SESSION]: PERSON } });
  S.state.sqlHook = (sql) => {
    if (/FROM `main`\.`inspire`\.`__inspire_session`/.test(sql) && /SELECT session_id, processing_status/.test(sql)) return S.sqlResult(COLUMNS, [[SESSION, 'running', '1.0', null, null, null, null, null, 'Acme']]);
    if (/run_type NOT IN/.test(sql)) return S.sqlResult(['run_id'], [['7802']]);
    return null;
  };
  S.state.respond = (u) => (u.pathname === '/api/2.1/jobs/runs/get' ? { data: { run_id: 7802, state: { life_cycle_state: 'RUNNING' }, tasks: [] } } : null);
  const got = await S.request('GET', `/api/inspire/session?inspire_database=${S.APP_DB}&warehouse_id=wh1&session_id=${SESSION}`, { person: PERSON });
  assert.equal(got.status, 200, got.text.slice(0, 300));
  assert.equal(got.data.session.processing_status, 'running');
  assert.ok(S.state.calls.some((c) => /\/api\/2\.1\/jobs\/runs\/get/.test(c.path || c.url || JSON.stringify(c))), 'the run was looked up');
});

test('the API document names running as the value a new session starts with, not done', () => {
  const doc = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'openapi.yaml'), 'utf8');
  assert.match(doc, /enum: \[running, ready, done, failed\]/);
  assert.doesNotMatch(doc, /a new session also starts as `done`/);
});
