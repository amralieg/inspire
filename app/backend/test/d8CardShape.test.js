// d8 integration (REQ-587 T-587-UI-09, T-587-UI-10): the data d6b's Runs page renders comes from the backend.
// A use case row carries merged_into (the card it was merged into, or null) and cross_domain (a boolean); a deferred run in the run plan list
// carries missing_tables (the plan tables that no longer exist, [] when all exist or the check cannot be made).
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');
const { createRunPlans } = require('../lib/runPlans');

test.after(() => S.stopServer());

const SID = '42';
const LIST = `/api/inspire/usecases?inspire_database=main.inspire&warehouse_id=wh1&session_id=${SID}`;
const base = { session_id: SID, use_case: 'Predict churn', statement: 's', primary_table: 'main.s.orders', tables_involved: '' };

test('T-587-UI-10: a listed use case carries merged_into (null when not merged) and cross_domain as a boolean', async () => {
  S.reset({ listedUseCases: [
    { ...base, id: 'N01-U01' },
    { ...base, id: 'N01-U02', merged_into: 'N01-U01', cross_domain: 'false' },
    { ...base, id: 'N01-U03', cross_domain: 'true' },
    { ...base, id: 'N01-U04', cross_domain: true },
  ] });
  const got = await S.request('GET', LIST, { person: 'amr@example.com' });
  assert.equal(got.status, 200, JSON.stringify(got.data));
  const by = Object.fromEntries(got.data.usecases.map((r) => [r.id, r]));
  assert.equal(by['N01-U01'].merged_into, null);
  assert.equal(by['N01-U01'].cross_domain, false);
  assert.equal(by['N01-U02'].merged_into, 'N01-U01');
  assert.equal(by['N01-U02'].cross_domain, false);
  assert.equal(by['N01-U03'].cross_domain, true);
  assert.equal(by['N01-U04'].cross_domain, true);
});

function planDeps({ existing, failCheck = false }) {
  const plan = { plan_version: 1, plan_id: 'p-1', session_id: '5001', run_type: 'Discover', order: 1, domain: 'D', core_tables: ['main.s.a', 'main.s.gone'], context_tables: ['main.t.ctx', 'main.t.lost'] };
  const checks = [];
  const mkRow = (id, status) => ({ plan_id: id, session_id: '5001', plan_json: JSON.stringify({ ...plan, plan_id: id }), status, job_run_id: null, updated_at: 't', owner: 'l@example.com', launch_json: '{}' });
  const rows = [mkRow('p-1', 'deferred'), mkRow('p-2', 'queued')];
  const cols = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];
  return { checks, deps: {
    executeSql: async (_h, _t, _w, sql) => {
      if (/information_schema/i.test(sql)) {
        checks.push(sql);
        if (failCheck) throw new Error('boom');
        return { manifest: { schema: { columns: [{ name: 'table_schema' }, { name: 'table_name' }] } }, result: { data_array: existing.map((t) => t.split('.').slice(1)) } };
      }
      return { manifest: { schema: { columns: cols.map((name) => ({ name })) } }, result: { data_array: rows.map((r) => cols.map((c) => r[c])) } };
    },
    sqlResultToObjects: (r) => { const c = r.manifest.schema.columns.map((x) => x.name); return (r.result.data_array || []).map((v) => Object.fromEntries(c.map((n, i) => [n, v[i]]))); },
    ensureTableColumns: async () => {}, launchRun: async () => ({ status: 200, body: { run_id: '1' } }), readRun: async () => ({ ok: true, data: { state: {} } }), cancelRun: async () => ({ ok: true }),
  } };
}
const ctx = { inspireDatabase: 'main.inspire', warehouseId: 'wh1', owner: 'l@example.com', sessionId: '5001', reqFor: () => ({ dbHost: 'h', dbToken: 't' }) };

test('T-587-UI-09: a deferred run lists the plan tables that no longer exist as missing_tables; other runs list none', async () => {
  const { deps, checks } = planDeps({ existing: ['main.s.a', 'main.t.ctx'] });
  const list = await createRunPlans(deps).list(ctx);
  const by = Object.fromEntries(list.map((r) => [r.plan_id, r]));
  assert.deepEqual(by['p-1'].missing_tables.slice().sort(), ['main.s.gone', 'main.t.lost']);
  assert.deepEqual(by['p-2'].missing_tables ?? [], []);
  assert.ok(checks.length >= 1, 'the existence check ran');
});

test('T-587-UI-09: when the existence check fails, missing_tables is empty (never a guess)', async () => {
  const { deps } = planDeps({ existing: [], failCheck: true });
  const list = await createRunPlans(deps).list(ctx);
  assert.deepEqual(list.find((r) => r.plan_id === 'p-1').missing_tables, []);
});
