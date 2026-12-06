// REQ-451: the plan prompt names the run's currency on every amount and tells the model to write its own amounts with it.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const ORDERS = 'main.s.orders';
const SESSION = { business_name: 'Acme', discovery_type: 'Deep', catalogs: 'main', schemas_str: 's', tables_str: ORDERS, inspire_database_name: 'main.inspire', generation_path: '/tmp/out', table_scope: JSON.stringify({}) };
const COLUMNS = [{ column_name: 'region', data_type: 'STRING', ordinal_position: 1 }, { column_name: 'event_date', data_type: 'DATE', ordinal_position: 2 }];
const BODY = { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', use_case_id: 'N01-U01', table: ORDERS, currency: 'EUR' };
const ENDPOINTS = [{ endpoints: [{ name: 'chat-1', state: { ready: 'READY' }, task: 'llm/v1/chat' }] }];
const plan = { case_noun: 'order', case_filter: null, groupings: [], metrics: [], drivers: [{ id: 'revenue_uplift', label: 'Uplift', on: true, why: 'more sales', asks: [
  { id: 'base_revenue_per_year', source: 'estimate', default: 600000, why: 'a guess' }, { id: 'uplift_pct', source: 'estimate', default: 100, why: 'a guess' }] }] };
const chat = (obj) => [{ choices: [{ message: { content: JSON.stringify(obj) } }] }];

test('REQ-451: every amount in the plan prompt carries the run currency', async () => {
  const prompts = [];
  const workspace = ({ path, method, body }) => {
    if (method !== 'POST' || !path.includes('/invocations')) return undefined;
    const first = body.messages[0].content;
    if (/^You anchor/.test(first)) return chat({ low: 200000, high: 2000000, typical: 600000, business_revenue_estimate: 5e9, reason: 'mid size', economic_trend: null });
    if (/^You review/.test(first)) return chat({ approved: true, amount: 600000, reason: 'ok' });
    prompts.push(body.messages.map((m) => m.content).join('\n'));
    return chat(plan);
  };
  const made = makeApp({ forwardedToken: 'person-tok', session: SESSION, columns: COLUMNS, workspace, responses: { 'GET /api/2.0/serving-endpoints': ENDPOINTS },
    statements: { 'AS records': () => ({ rows: [{ records: '4000', days: '365' }] }) } });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/value/case-plan`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'person@example.com' }, body: JSON.stringify(BODY) });
    assert.equal(resp.status, 200);
  } finally { await srv.close(); }
  assert.ok(prompts.length > 0);
  assert.match(prompts[0], /about 600000 EUR per year \(between 200000 EUR and 2000000 EUR\)/);
  assert.match(prompts[0], /with EUR after it, never a bare number/);
});
