// RUN-1, RUN-2, RUN-3 (cost figure): run states (Archived label), archive / restore / delete / assets / saved_cost routes of the run plan store.
// The SQL store is the same in-memory __inspire_run_plans model as d6RunPlans.test.js, plus the tables a delete must never touch.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const PERSON = 'l@example.com';
const OTHER = 'm@example.com';
const COLUMNS = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];
const paramOf = (body, name) => ((body.parameters || []).find((p) => p.name === name) || {}).value;
const planOf = (n) => ({ plan_version: 1, plan_id: `p-${n}`, session_id: '5001', run_type: 'Discover', order: n, domain: `Dom${n}`, core_tables: [`main.d${n}.a`, `main.d${n}.b`], context_tables: [`main.d${n}.c`], planned_at: '2026-11-28T10:00:00Z' });
const row = (n, status, extra = {}) => ({ plan_id: `p-${n}`, session_id: '5001', plan_json: JSON.stringify(planOf(n)), status, job_run_id: null, owner: PERSON, launch_json: '{}', updated_at: '2026-11-28T10:00:00Z', ...extra });


function world(initial, { implement = [] } = {}) {
  const rows = initial.slice();
  const writes = [];
  S.reset({ managers: [PERSON, OTHER], runStates: { 801: { life_cycle_state: 'RUNNING' } } });
  S.state.sqlHook = (sql, body) => {
    if (/^\s*(DELETE|DROP|TRUNCATE)\b/i.test(sql) || /^\s*UPDATE\b(?!.*__inspire_run_plans)/is.test(sql)) writes.push(sql);
    if (/^\s*DELETE\s+FROM\b.*__inspire_run_plans/is.test(sql)) {
      const at = rows.findIndex((r) => r.plan_id === paramOf(body, 'plan_id') && r.session_id === paramOf(body, 'session_id'));
      if (at >= 0) rows.splice(at, 1);
      return S.sqlResult(['num_affected_rows'], [['1']]);
    }
    if (/^\s*DELETE\s+FROM\b.*__inspire_usecases/is.test(sql)) return S.sqlResult(['num_affected_rows'], [['3']]);
    if (/^\s*SELECT\b.*__inspire_implement/is.test(sql)) {
      const cols = ['app_name', 'app_url', 'dashboard_id', 'dashboard_url', 'genie_space_id', 'genie_space_url'];
      return S.sqlResult(cols, implement.map((r) => cols.map((c) => r[c] ?? null)));
    }
    if (!/__inspire_run_plans/.test(sql)) return null;
    if (/^\s*CREATE\s+TABLE/i.test(sql)) return S.sqlResult(['ok'], [['1']]);
    if (/^\s*UPDATE\b/i.test(sql)) {
      const r = rows.find((x) => x.plan_id === paramOf(body, 'plan_id'));
      for (const key of ['status', 'job_run_id', 'launch_json']) { const v = paramOf(body, key); if (r && v !== undefined) r[key] = v; }
      return S.sqlResult(['num_affected_rows'], [['1']]);
    }
    if (/^\s*(SELECT|WITH)\b/i.test(sql)) return S.sqlResult(COLUMNS, rows.map((r) => COLUMNS.map((c) => r[c] ?? null)));
    return null;
  };
  return { rows, writes };
}
const Q = `inspire_database=${S.APP_DB}&warehouse_id=${S.APP_WAREHOUSE}`;
const post = (route, planId, person = PERSON) => S.request('POST', `/api/inspire/runplans/${route}`, { person, body: { planId, inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE } });
const get = (route, planId, person = PERSON) => S.request('GET', `/api/inspire/runplans/${route}?${Q}&planId=${planId}`, { person });
const list = (more = '') => S.request('GET', `/api/inspire/runplans?${Q}${more}`, { person: PERSON });
const statusOf = (w, id) => w.rows.find((r) => r.plan_id === id).status;

test('RUN-1: the list carries a label per state and hides archived runs unless include=archived', async () => {
  world([row(1, 'running', { job_run_id: '801' }), row(2, 'queued'), row(3, 'done'), row(4, 'archived'), row(5, 'failed'), row(6, 'cancelled'), row(7, 'deferred')]);
  const def = await list();
  assert.equal(def.status, 200, def.text);
  assert.deepEqual(def.data.runs.map((r) => [r.plan_id, r.label]), [['p-1', 'Running'], ['p-2', 'Enqueued'], ['p-3', 'Completed'], ['p-5', 'Failed'], ['p-6', 'Cancelled'], ['p-7', 'Deferred']]);
  const all = await list('&include=archived');
  const archived = all.data.runs.find((r) => r.plan_id === 'p-4');
  assert.deepEqual([archived.status, archived.label], ['archived', 'Archived']);
  assert.equal(all.data.runs.length, 7);
});

test('RUN-2: archive moves done, failed and cancelled runs to archived; restore returns the previous finished status', async () => {
  const w = world([row(1, 'done'), row(2, 'failed'), row(3, 'cancelled')]);
  for (const [n, was] of [[1, 'done'], [2, 'failed'], [3, 'cancelled']]) {
    const a = await post('archive', `p-${n}`);
    assert.equal(a.status, 200, a.text);
    assert.deepEqual(a.data, { ok: true, status: 'archived' });
    assert.equal(statusOf(w, `p-${n}`), 'archived');
    const r = await post('restore', `p-${n}`);
    assert.equal(r.status, 200, r.text);
    assert.equal(r.data.status, was);
    assert.equal(statusOf(w, `p-${n}`), was);
  }
});

test('RUN-2: archive refuses running, queued, deferred and planned runs with 409 and plain words; restore refuses a run that is not archived', async () => {
  const w = world([row(1, 'running', { job_run_id: '801' }), row(2, 'queued'), row(3, 'deferred'), row(4, 'planned'), row(5, 'done'), row(6, 'archived', { launch_json: JSON.stringify({ archived_from: 'done' }) })]);
  // REQ-616 R04: a second Archive click on a run another tab already archived is a conflict the page explains with the true reason, not "Cancel it first".
  const again = await post('archive', 'p-6');
  assert.equal(again.status, 409, again.text);
  assert.equal(again.data.error, 'This run is already archived.');
  for (const n of [1, 2, 3, 4]) {
    const a = await post('archive', `p-${n}`);
    assert.equal(a.status, 409, a.text);
    assert.equal(a.data.error, 'Only a finished run can be archived. Cancel it first.');
  }
  const r = await post('restore', 'p-5');
  assert.equal(r.status, 409, r.text);
  assert.match(r.data.error, /not archived/i);
  assert.equal(statusOf(w, 'p-1'), 'running');
});

test('RUN-2: archive, restore and delete follow the cancel ownership rule (another person gets 404, nothing changes)', async () => {
  const w = world([row(1, 'done'), row(2, 'archived', { launch_json: JSON.stringify({ archived_from: 'done' }) })]);
  for (const [route, id] of [['archive', 'p-1'], ['restore', 'p-2'], ['delete', 'p-1']]) {
    const got = await post(route, id, OTHER);
    assert.equal(got.status, 404, `${route}: ${got.text}`);
  }
  assert.deepEqual(w.rows.map((r) => r.status), ['done', 'archived']);
});

test('RUN-2: delete removes the run row and its use-case rows only, never an App, dashboard or Genie space', async () => {
  const w = world([row(1, 'done'), row(2, 'archived'), row(3, 'failed')], { implement: [{ app_name: 'a1', app_url: 'https://a1.example/', dashboard_id: 'd1', genie_space_id: 'g1' }] });
  const got = await post('delete', 'p-1');
  assert.equal(got.status, 200, got.text);
  assert.equal(got.data.ok, true);
  assert.deepEqual(w.rows.map((r) => r.plan_id), ['p-2', 'p-3']);
  assert.equal((await post('delete', 'p-2')).status, 200);
  assert.deepEqual(w.rows.map((r) => r.plan_id), ['p-3']);
  const touched = w.writes.filter((s) => !/__inspire_run_plans|__inspire_usecases/.test(s));
  assert.deepEqual(touched, [], 'only the run state and use-case tables are written');
  assert.ok(w.writes.some((s) => /DELETE\s+FROM.*__inspire_usecases/is.test(s)), 'the use-case rows of the run are removed');
  assert.ok(!w.writes.some((s) => /__inspire_implement/.test(s)), 'implement rows (the built assets) stay');
  assert.ok(!S.state.calls || !S.state.calls.some((c) => /DELETE/.test(String(c.method)) && /apps|lakeview|genie/.test(String(c.url || c.path || ''))), 'no App, dashboard or Genie call');
});

test('RUN-2: delete refuses a running or queued run with 409 and removes nothing', async () => {
  const w = world([row(1, 'running', { job_run_id: '801' }), row(2, 'queued')]);
  for (const n of [1, 2]) {
    const got = await post('delete', `p-${n}`);
    assert.equal(got.status, 409, got.text);
    assert.equal(got.data.error, 'This run is still running or queued. Cancel it first.');
  }
  assert.equal(w.rows.length, 2);
  assert.deepEqual(w.writes, []);
});

test('RUN-2: assets lists the Apps, dashboards and Genie spaces the run built', async () => {
  world([row(1, 'done')], { implement: [{ app_name: 'app-one', app_url: 'https://app-one.example/', dashboard_id: 'dash1', dashboard_url: 'https://h.example/dash1', genie_space_id: 'gs1', genie_space_url: 'https://h.example/gs1' }, { app_name: 'app-one', app_url: 'https://app-one.example/' }] });
  const got = await get('assets', 'p-1');
  assert.equal(got.status, 200, got.text);
  assert.deepEqual(got.data, { apps: [{ name: 'app-one', url: 'https://app-one.example/' }], dashboards: [{ name: 'dash1', url: 'https://h.example/dash1' }], genie: [{ name: 'gs1', url: 'https://h.example/gs1' }] });
});

test('RUN-3: saved_cost is tables x hours x rate minus the recorded LLM and DBU cost; an unrecorded part is null and said so', async () => {
  const { RUN_COST_BASELINE } = require('../lib/runPlans');
  const manual = 3 * RUN_COST_BASELINE.hours_per_table * RUN_COST_BASELINE.hourly_rate;
  world([row(1, 'done', { launch_json: JSON.stringify({ cost: { llm_usd: 1.5, dbu_usd: 2.5 } }) }), row(2, 'done')]);
  const known = await get('saved_cost', 'p-1');
  assert.equal(known.status, 200, known.text);
  assert.equal(known.data.formula, 'tables x hours_per_table x hourly_rate - (llm_cost + dbu_cost)');
  assert.deepEqual(known.data.inputs, { tables: 3, hours_per_table: RUN_COST_BASELINE.hours_per_table, hourly_rate: RUN_COST_BASELINE.hourly_rate, llm_cost: 1.5, dbu_cost: 2.5, currency: 'USD' });
  assert.equal(known.data.manual_estimate, manual);
  assert.equal(known.data.actual_cost, 4);
  assert.equal(known.data.saved, manual - 4);
  const unknown = await get('saved_cost', 'p-2');
  assert.equal(unknown.data.inputs.llm_cost, null);
  assert.equal(unknown.data.inputs.dbu_cost, null);
  assert.equal(unknown.data.actual_cost, null);
  assert.equal(unknown.data.saved, null);
  assert.equal(unknown.data.manual_estimate, manual);
  assert.match(unknown.data.formula, /llm_cost.*dbu_cost.*(not recorded|unknown)/i);
});

test('RUN-3b: a run that ends records its actual cost in launch_json.cost; a part that cannot be priced stays null with a reason', async () => {
  const { LLM_USD_PER_MTOK, DBU_RATES } = require('../lib/runPlans');
  const ledger = [{ models: 'databricks-claude-sonnet-4-5', tokens_in: '1000000', tokens_out: '100000', cache_read_tokens: '2000000', cache_write_tokens: '0' }];
  const w = world([row(1, 'running', { job_run_id: '801' }), row(2, 'running', { job_run_id: '802' }), row(3, 'running', { job_run_id: '803' })]);
  const plain = S.state.sqlHook;
  const cols = ['models', 'tokens_in', 'tokens_out', 'cache_read_tokens', 'cache_write_tokens'];
  S.state.sqlHook = (sql, body) => (/__inspire_step_ledger/.test(sql)
    ? S.sqlResult(cols, (paramOf(body, 'job_run_id') === '801' ? ledger : []).map((r) => cols.map((c) => r[c]))) : plain(sql, body));
  S.state.runStates = {
    801: { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS', execution_duration: 7200000 },
    802: { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS', execution_duration: 3600000, tasks: [{ task_key: 't', cluster_instance: { cluster_id: 'c1' } }] },
    803: { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS' },
  };
  assert.equal((await list()).status, 200);
  const sonnet = LLM_USD_PER_MTOK.find(([k]) => k === 'claude-sonnet')[1];
  const rate = DBU_RATES.serverless;
  const cost = (n) => JSON.parse(w.rows.find((r) => r.plan_id === `p-${n}`).launch_json).cost;
  const one = cost(1);
  assert.ok(Math.abs(one.llm_usd - (sonnet.input + 0.1 * sonnet.output + 2 * 0.1 * sonnet.input)) < 1e-9, `llm_usd ${one.llm_usd}`);
  assert.deepEqual(one.llm_tokens, { input: 1000000, output: 100000, cache_read: 2000000, cache_write: 0 });
  assert.ok(Math.abs(one.dbu - 2 * rate.dbu_per_hour) < 1e-9 && Math.abs(one.dbu_usd - 2 * rate.dbu_per_hour * rate.usd_per_dbu) < 1e-9);
  assert.match(one.source.dbu, /execution_duration/);
  const classic = cost(2);
  assert.deepEqual([classic.llm_usd, classic.dbu_usd, classic.dbu], [null, null, null]);
  assert.match(classic.source.llm, /no step ledger rows/);
  assert.match(classic.source.dbu, /classic cluster/);
  assert.match(cost(3).source.dbu, /no execution_duration/);
  const saved = await get('saved_cost', 'p-1');
  assert.equal(saved.data.actual_cost, one.llm_usd + one.dbu_usd);
});

test('RUN-2: the new routes have a route policy', () => {
  const { ROUTE_POLICY } = require('../lib/routePolicy');
  for (const k of ['POST /api/inspire/runplans/archive', 'POST /api/inspire/runplans/restore', 'POST /api/inspire/runplans/delete', 'GET /api/inspire/runplans/assets', 'GET /api/inspire/runplans/saved_cost']) assert.ok(ROUTE_POLICY[k], `${k} has a route policy`);
});
