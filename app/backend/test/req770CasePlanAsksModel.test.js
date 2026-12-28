// REQ-770: the case-plan route consults the model with the record count and the kind of data it read.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const ORDERS = 'main.s.orders';
const SESSION = { business_name: 'Acme', discovery_type: 'Deep', catalogs: 'main', schemas_str: 's', tables_str: ORDERS, inspire_database_name: 'main.inspire',
  generation_path: '/tmp/out', table_scope: JSON.stringify({}) };
const COLUMNS = [
  { column_name: 'region', data_type: 'STRING', ordinal_position: 1 }, { column_name: 'status', data_type: 'STRING', ordinal_position: 2 },
  { column_name: 'avg_amount', data_type: 'DOUBLE', ordinal_position: 3 }, { column_name: 'event_date', data_type: 'DATE', ordinal_position: 4 },
];
const BODY = { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', use_case_id: 'N01-U01', table: ORDERS };
const MODEL_PLAN = {
  case_noun: 'fraud case', case_filter: { column: 'status', op: '=', value: 'SECRETFLAG' },
  groupings: [{ column: 'region', label: 'By region' }],
  metrics: [{ id: 'avg_amount', label: 'Average amount', column: 'avg_amount', agg: 'avg' }],
  drivers: [{ id: 'risk_avoided', label: 'Fraud avoided', on: true, why: 'fewer losses', asks: [
    { id: 'incidents_per_year', source: 'data', metric: 'records' }, { id: 'cost_per_incident', source: 'data', metric: 'avg_amount' },
    { id: 'reduction_pct', source: 'estimate', default: 30, why: 'a guess' }] }],
};
const ENDPOINTS = [{ endpoints: [{ name: 'chat-1', state: { ready: 'READY' }, task: 'llm/v1/chat' }] }];
const modelWorks = { 'GET /api/2.0/serving-endpoints': ENDPOINTS, 'POST /serving-endpoints/chat-1/invocations': [{ choices: [{ message: { content: JSON.stringify(MODEL_PLAN) } }] }] };
const modelDenied = { 'GET /api/2.0/serving-endpoints': ENDPOINTS, 'POST /serving-endpoints/chat-1/invocations': [{ message: 'denied' }, 403] };
// 365 days of data: 1000 and 3000 records, and an average amount of 10 and 20.
const GROUPED = { rows: [{ g: 'north', records: '1000', days: '365', m_avg_amount: '10' }, { g: 'south', records: '3000', days: '365', m_avg_amount: '20' }] };

// The population count (REQ-448): the records and days of the whole table, which the grouped rows add up to.
const POPULATION = { rows: [{ records: '4000', days: '365' }] };
const appWith = (responses, statements = {}) => makeApp({ forwardedToken: 'person-tok', session: SESSION, columns: COLUMNS, responses, statements: { 'AS records': (sql) => (sql.includes(' AS g') ? GROUPED : POPULATION), ...statements } });
async function call(made, method, route, body) {
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}${route}`, { method, headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'person@example.com' }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { status: resp.status, data: await resp.json() };
  } finally {
    await srv.close();
  }
}

test('REQ-770: case-plan asks the model with the records read and the column kinds of the table', async () => {
  const made = appWith(modelWorks);
  const got = await call(made, 'POST', '/api/inspire/value/case-plan', BODY);
  assert.equal(got.status, 200, JSON.stringify(got.data));
  const asked = made.fetches.filter((f) => f.path.includes('/serving-endpoints/chat-1/invocations'));
  assert.ok(asked.length >= 1, 'the model is consulted');
  const user = asked.map((f) => JSON.parse(f.opts.body).messages.find((m) => m.role === 'user').content).find((c) => c.startsWith('Table:'));
  assert.ok(user, 'the planning question names the table');
  assert.match(user, /Rows: 4,000/, 'the record count read from the table');
  assert.match(user, /Numeric columns: avg_amount/);
  assert.match(user, /region STRING/);
  assert.match(user, /avg_amount DOUBLE/);
});
