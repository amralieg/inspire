// d16b acceptance (REQ-592 T-592-UI-02): the "ledger or its cache columns are missing" memo expires. On a fresh install the step ledger does not
// exist until the first run writes it (and the agent adds the cache columns on that run), so a memo kept for the life of the App would show
// "unknown" forever after the first page load. Within the expiry the second page load still does not ask again. Never edited after.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const COLUMNS = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];
const LEDGER_COLUMNS = ['session_id', 'n_rows', 'cache_read', 'input_total', 'saved_usd'];
const planOf = (session) => ({ plan_version: 1, plan_id: 'p-1', session_id: session, run_type: 'Discover', order: 1, domain: 'Dom1', core_tables: ['main.dom1.a'], planned_at: '2026-11-28T10:00:00Z' });
const row = { plan_id: 'p-1', session_id: '5001', plan_json: JSON.stringify(planOf('5001')), status: 'done', job_run_id: null, updated_at: '2026-11-28T10:00:00Z', owner: 'l@example.com', launch_json: null };

function setup() {
  const state = { at: Date.parse('2026-11-28T10:30:00Z'), ledgerError: '[TABLE_OR_VIEW_NOT_FOUND] The table or view cannot be found', calls: 0 };
  const table = (cols, rows) => ({ manifest: { schema: { columns: cols.map((name) => ({ name })) } }, result: { data_array: rows.map((r) => cols.map((c) => r[c] ?? null)) } });
  const deps = {
    executeSql: async (_h, _t, _w, statement) => {
      if (/__inspire_step_ledger/.test(statement)) {
        state.calls += 1;
        if (state.ledgerError) throw new Error(state.ledgerError);
        return table(LEDGER_COLUMNS, [{ session_id: '5001', n_rows: 3, cache_read: 600, input_total: 1000, saved_usd: 0.42 }]);
      }
      return table(COLUMNS, [row]);
    },
    sqlResultToObjects: (r) => {
      const cols = r.manifest.schema.columns.map((c) => c.name);
      return (r.result.data_array || []).map((vals) => Object.fromEntries(cols.map((c, i) => [c, vals[i]])));
    },
    ensureTableColumns: async () => {},
    launchRun: async () => ({ status: 200, body: { run_id: '1' } }),
    readRun: async () => ({ ok: true, status: 200, data: { state: {} } }),
    cancelRun: async () => ({ ok: true }),
    now: () => new Date(state.at),
  };
  const plans = require('../lib/runPlans').createRunPlans(deps);
  const ctx = { inspireDatabase: S.APP_DB, warehouseId: S.APP_WAREHOUSE, reqFor: () => ({ headers: {} }), owner: 'l@example.com', sessionId: '' };
  return { state, listAll: () => plans.listAll(ctx) };
}

test('T-592-UI-02: a missing ledger is re-read after the memo expires, so the first run after install shows its figure (must-fail on d16)', async () => {
  const { state, listAll } = setup();
  assert.deepEqual((await listAll()).runs[0].cache, { hit_pct: null, saved_usd: null });
  state.ledgerError = null; // the first run writes the ledger with the cache columns
  state.at += 60 * 1000;
  assert.deepEqual((await listAll()).runs[0].cache, { hit_pct: null, saved_usd: null }, 'within the expiry the memo still holds');
  assert.equal(state.calls, 1, 'within the expiry the second page load does not ask again');
  state.at += 10 * 60 * 1000;
  assert.deepEqual((await listAll()).runs[0].cache, { hit_pct: 60, saved_usd: 0.42 }, 'after the expiry the ledger is read again');
  assert.equal(state.calls, 2);
});
