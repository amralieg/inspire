// d00_12 (RC7W-W4-05, -06, -07): one press one answer, the review is asked about the saved amount, and no estimate falls back to a shared bucket amount.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');
const VCP = require('../lib/valueCasePlan');

const COLUMNS = [{ column_name: 'region', data_type: 'STRING', ordinal_position: 1 }, { column_name: 'event_date', data_type: 'DATE', ordinal_position: 2 }];
const SESSION = { business_name: 'Acme', discovery_type: 'Deep', catalogs: 'main', schemas_str: 's', tables_str: 'main.s.t', inspire_database_name: 'main.inspire', generation_path: '/tmp/out', table_scope: JSON.stringify({}) };
const planOf = (base) => ({ case_noun: 'order', case_filter: null, groupings: [], metrics: [], drivers: [{ id: 'revenue_uplift', label: 'Uplift', on: true, why: 'more sales', asks: [
  { id: 'base_revenue_per_year', source: 'estimate', default: base, why: 'a guess' }, { id: 'uplift_pct', source: 'estimate', default: 10, why: 'a guess' }] }] });

// A stub model whose plan differs on every call; `prompts` collects the review prompts.
async function press(state, times = 1) {
  const made = makeApp({ forwardedToken: 'person-tok', session: SESSION, columns: COLUMNS,
    workspace: ({ path: p, body }) => {
      if (!p.endsWith('/chat-new/invocations')) return undefined;
      const first = String(body.messages[0].content);
      const reply = (o) => [{ choices: [{ message: { content: JSON.stringify(o) } }] }, 200];
      if (/^You anchor/.test(first)) return reply({});
      if (/^You review/.test(first)) { state.prompts.push(String(body.messages[1].content)); return reply({ approved: true, amount: 0, reason: 'ok' }); }
      state.calls += 1;
      return reply(planOf(1000000 * state.calls));
    },
    responses: { 'GET /api/2.0/serving-endpoints': [{ endpoints: [{ name: 'chat-new', state: { ready: 'READY' }, task: 'llm/v1/chat' }] }] },
    statements: { 'AS records': { rows: [{ g: 'north', records: '1000', days: '365', records_total: '1000' }] } } });
  const srv = await listen(made.app);
  try {
    const plans = [];
    for (let i = 0; i < times; i += 1) { // the same server answers every press
      const resp = await fetch(`${srv.url}/api/inspire/value/case-plan`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'p@example.com' },
        body: JSON.stringify({ inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', use_case_id: 'N01-U01', table: 'main.s.t' }) });
      plans.push((await resp.json()).plan);
    }
    return plans;
  } finally {
    await srv.close();
  }
}
const totalOf = (plan) => VCP.yearlyOf(plan, { currency: 'USD' }).yearly.total.amount;

test('same inputs give the same value twice', async () => {
  const state = { calls: 0, prompts: [] };
  const [a, b] = await press(state, 2);
  assert.equal(totalOf(b), totalOf(a));
});

test('review prompt carries the saved amount', async () => {
  const state = { calls: 0, prompts: [] };
  const [plan] = await press(state);
  assert.ok(state.prompts.length >= 1);
  assert.ok(state.prompts[0].includes(`Plan value per year: ${totalOf(plan)}`), `${state.prompts[0]} vs ${totalOf(plan)}`);
});

test('two use cases with different inputs never share the fallback amount', () => {
  const cols = [{ column_name: 'region', data_type: 'STRING' }];
  const uc = { use_case: 'reduce manual hours', statement: 'cost of manual review' };
  const amountFor = (records) => totalOf({ ...VCP.defaultPlanOf(uc, cols, ''), days: 365, groups: [{ g: 'a', records_per_year: records, metrics: {} }] });
  assert.notEqual(amountFor(1000), amountFor(5000));
});
