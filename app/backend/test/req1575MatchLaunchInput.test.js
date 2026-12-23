const test = require('node:test');
const assert = require('node:assert/strict');
const { createRunPlans } = require('../lib/runPlans');

const SESSION = '1766400000000123456';
const DB = 'main.inspire';
const planOf = (type, extra = {}) => ({ plan_version: 1, plan_id: `${SESSION}-r1`, session_id: SESSION, run_type: type, order: 1, domain: 'Sales',
  core_tables: ['main.sales.a'], context_tables: [], planned_at: '2026-12-23T10:00:00Z', ...extra });
const matchPlan = () => planOf('Match', { user_use_cases: [{ ref: '1', text: 'Churn: who leaves' }] });

function harness() {
  const statements = [];
  const deps = {
    executeSql: async (_h, _t, _w, sql, parameters) => { statements.push({ sql, parameters: parameters || [] }); return { manifest: { schema: { columns: [] } }, result: { data_array: [] } }; },
    sqlResultToObjects: () => [],
    ensureTableColumns: async () => {},
    launchRun: async () => ({ status: 200, body: { run_id: 1 } }),
  };
  return { statements, plans: createRunPlans(deps) };
}
const ctxOf = (extra) => ({ inspireDatabase: DB, warehouseId: 'w1', reqFor: () => ({}), owner: 'a@example.com', ...extra });
const inputInserts = (statements) => statements.filter((s) => /INSERT INTO .*__inspire_match_input/.test(s.sql));
const valueOf = (s, name) => (s.parameters.find((p) => p.name === name) || {}).value;

test('REQ-1575: a Match launch writes the typed use cases to __inspire_match_input for the launch session', async () => {
  const h = harness();
  await h.plans.launch(ctxOf({ runs: [{ selected: true, plan: matchPlan() }], useCases: [{ name: 'Churn', description: 'who leaves' }, { name: 'Upsell' }] }));
  const inserts = inputInserts(h.statements);
  assert.equal(inserts.length, 1);
  assert.equal(valueOf(inserts[0], 'session_id'), SESSION);
  assert.deepEqual([valueOf(inserts[0], 'n1'), valueOf(inserts[0], 'd1'), valueOf(inserts[0], 'n2')], ['Churn', 'who leaves', 'Upsell']);
  const inputAt = h.statements.indexOf(inserts[0]);
  const planAt = h.statements.findIndex((s) => /INSERT INTO .*__inspire_run_plans/.test(s.sql));
  assert.ok(inputAt >= 0 && planAt > inputAt, 'the inputs are saved before the run can start');
});

test('REQ-1575: a Match launch with no typed use case is refused, a Discover launch writes no input rows', async () => {
  const h = harness();
  await assert.rejects(h.plans.launch(ctxOf({ runs: [{ selected: true, plan: matchPlan() }], useCases: [] })), /at least one use case/);
  const d = harness();
  await d.plans.launch(ctxOf({ runs: [{ selected: true, plan: planOf('Discover') }] }));
  assert.equal(inputInserts(d.statements).length, 0);
});
