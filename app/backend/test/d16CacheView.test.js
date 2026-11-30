// d16 acceptance (REQ-592 T-592-UI-01..03, contract: step ledger): the runs response carries the prompt-cache aggregate of each run's session,
// read from <inspire_db>.__inspire_step_ledger with ONE parameterised GROUP BY session_id query, never request/response text.
// The ledger is modelled by a hook that answers the aggregate with these columns: session_id, n_rows, cache_read, input_total, saved_usd
// (sums over the rows whose counts are real; NULL when no such row has the column filled). Written before the implementation; never edited after.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const PERSON = 'l@example.com';
const COLUMNS = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];
const planOf = (n, session) => ({
  plan_version: 1, plan_id: `p-${n}`, session_id: session, run_type: 'Discover', order: n, domain: `Dom${n}`,
  core_tables: [`main.dom${n}.a`], planned_at: '2026-11-28T10:00:00Z',
});
const runRow = (n, session, status = 'done') => ({ plan_id: `p-${n}`, session_id: session, plan_json: JSON.stringify(planOf(n, session)), status, job_run_id: null, updated_at: '2026-11-28T10:00:00Z', owner: PERSON, launch_json: '{}' });
const LEDGER_COLUMNS = ['session_id', 'n_rows', 'cache_read', 'cache_write', 'input_total', 'saved_usd'];

function setup({ ledger = [], ledgerError = null, rows = [runRow(1, '5001'), runRow(2, '5002')] } = {}) {
  const ledgerCalls = [];
  const deps = {
    executeSql: async (_h, _t, _w, statement, parameters = []) => {
      if (/__inspire_step_ledger/.test(statement)) {
        ledgerCalls.push({ statement, parameters });
        if (ledgerError) throw new Error(ledgerError);
        return { manifest: { schema: { columns: LEDGER_COLUMNS.map((name) => ({ name })) } }, result: { data_array: ledger.map((r) => LEDGER_COLUMNS.map((c) => r[c] ?? null)) } };
      }
      return { manifest: { schema: { columns: COLUMNS.map((name) => ({ name })) } }, result: { data_array: rows.map((r) => COLUMNS.map((c) => r[c] ?? null)) } };
    },
    sqlResultToObjects: (r) => {
      const cols = r.manifest.schema.columns.map((c) => c.name);
      return (r.result.data_array || []).map((vals) => Object.fromEntries(cols.map((c, i) => [c, vals[i]])));
    },
    ensureTableColumns: async () => {},
    launchRun: async () => ({ status: 200, body: { run_id: '1' } }),
    readRun: async () => ({ ok: true, status: 200, data: { state: {} } }),
    cancelRun: async () => ({ ok: true }),
    now: () => new Date('2026-11-28T10:30:00Z'),
  };
  const mod = require('../lib/runPlans');
  const plans = mod.createRunPlans(deps);
  const ctx = { inspireDatabase: S.APP_DB, warehouseId: S.APP_WAREHOUSE, reqFor: () => ({ headers: {} }), owner: PERSON, sessionId: '' };
  const listAll = async (extra = {}) => {
    assert.equal(typeof plans.listAll, 'function', 'runPlans exposes listAll(ctx) answering { runs, cache }');
    return plans.listAll({ ...ctx, ...extra });
  };
  return { listAll, ledgerCalls };
}

test('T-592-UI-01: 600 read, 300 uncached, 100 write, 0.42 USD give 60% and $0.42 on the run and in the session map (must-fail on the base)', async () => {
  const { listAll } = setup({ ledger: [{ session_id: '5001', n_rows: '4', cache_read: '600', input_total: '1000', saved_usd: '0.42' }] });
  const got = await listAll();
  assert.deepEqual(got.runs.find((r) => r.plan_id === 'p-1').cache, { hit_pct: 60, saved_usd: 0.42 });
  assert.deepEqual(got.cache['5001'], { hit_pct: 60, saved_usd: 0.42 });
});

test('T-592-UI-01: a run whose session has 0 ledger rows carries no cache figure (must-fail on the base)', async () => {
  const { listAll } = setup({ ledger: [{ session_id: '5001', n_rows: '4', cache_read: '600', input_total: '1000', saved_usd: '0.42' }] });
  const got = await listAll();
  assert.equal(got.runs.find((r) => r.plan_id === 'p-2').cache, null);
  assert.equal(got.cache['5002'], undefined);
});

test('T-592-UI-01: the hit rate is rounded to a whole percent (must-fail on the base)', async () => {
  const { listAll } = setup({ ledger: [{ session_id: '5001', n_rows: '2', cache_read: '2', input_total: '3', saved_usd: '1.5' }] });
  assert.equal((await listAll()).cache['5001'].hit_pct, 67);
});

test('T-592-UI-02: all-NULL columns, or only estimated counts, answer unknown, never 0% (must-fail on the base)', async () => {
  const { listAll } = setup({ ledger: [{ session_id: '5001', n_rows: '3', cache_read: null, input_total: null, saved_usd: null }] });
  assert.deepEqual((await listAll()).cache['5001'], { hit_pct: null, saved_usd: null });
});

test('T-592-UI-02: a hit rate with no price keeps the rate and leaves $ saved unknown (must-fail on the base)', async () => {
  const { listAll } = setup({ ledger: [{ session_id: '5001', n_rows: '3', cache_read: '600', input_total: '1000', saved_usd: null }] });
  assert.deepEqual((await listAll()).cache['5001'], { hit_pct: 60, saved_usd: null });
});

test('T-592-UI-02: a ledger without the cache columns answers unknown for every run, the runs still list, and the miss is remembered (must-fail on the base)', async () => {
  const { listAll, ledgerCalls } = setup({ ledgerError: '[UNRESOLVED_COLUMN.WITH_SUGGESTION] A column cache_read_tokens cannot be resolved' });
  const first = await listAll();
  assert.equal(first.runs.length, 2, 'the page still lists its runs');
  assert.deepEqual(first.runs[0].cache, { hit_pct: null, saved_usd: null });
  assert.deepEqual(first.runs[1].cache, { hit_pct: null, saved_usd: null });
  await listAll();
  assert.equal(ledgerCalls.length, 1, 'one memo per table: the second page load does not ask again');
});

test('T-592-UI-02: a ledger table that does not exist yet also answers unknown, not an error (must-fail on the base)', async () => {
  const { listAll } = setup({ ledgerError: '[TABLE_OR_VIEW_NOT_FOUND] The table or view cannot be found' });
  const got = await listAll();
  assert.deepEqual(got.runs[0].cache, { hit_pct: null, saved_usd: null });
});

test('T-592-UI-03: one parameterised GROUP BY session_id query serves all listed runs and never reads request or response text (must-fail on the base)', async () => {
  const { listAll, ledgerCalls } = setup({ ledger: [
    { session_id: '5001', n_rows: '4', cache_read: '600', input_total: '1000', saved_usd: '0.42' },
    { session_id: '5002', n_rows: '1', cache_read: '0', input_total: '50', saved_usd: '0' },
  ] });
  await listAll();
  assert.equal(ledgerCalls.length, 1, 'one query per page load');
  const { statement, parameters } = ledgerCalls[0];
  assert.match(statement, /GROUP\s+BY\s+session_id/i);
  assert.doesNotMatch(statement, /SELECT\s+\*/i);
  assert.doesNotMatch(statement, /\b(request|response|message|result_json)\b/i, 'no text column is read');
  assert.doesNotMatch(statement, /5001|5002/, 'session ids travel as parameters');
  assert.deepEqual(parameters.map((p) => p.value).sort(), ['5001', '5002']);
  for (const name of ['tokens_in', 'tokens_estimated', 'cache_read_tokens', 'cache_write_tokens', 'cache_saved_usd']) assert.match(statement, new RegExp(name));
  assert.doesNotMatch(statement, /\b(CREATE|ALTER|INSERT|UPDATE)\b/i, 'the UI does no DDL');
});

test('T-592-UI-01: the monitor asks for one session and gets its figure even when no run plan exists (must-fail on the base)', async () => {
  const { listAll } = setup({ rows: [], ledger: [{ session_id: '5001', n_rows: '4', cache_read: '600', input_total: '1000', saved_usd: '0.42' }] });
  const got = await listAll({ sessionId: '5001' });
  assert.deepEqual(got.runs, []);
  assert.deepEqual(got.cache['5001'], { hit_pct: 60, saved_usd: 0.42 });
});

test('RC5-592-01: a failed run whose rows report no cache activity (0 read, 0 write) answers unknown, never 0%; 0 read with writes is a real 0%', async () => {
  const none = setup({ ledger: [{ session_id: '5001', n_rows: '2', cache_read: '0', cache_write: '0', input_total: '50', saved_usd: '0' }] });
  assert.deepEqual((await none.listAll()).cache['5001'], { hit_pct: null, saved_usd: null });
  const real = setup({ ledger: [{ session_id: '5001', n_rows: '2', cache_read: '0', cache_write: '40', input_total: '50', saved_usd: '0' }] });
  assert.deepEqual((await real.listAll()).cache['5001'], { hit_pct: 0, saved_usd: 0 });
});
