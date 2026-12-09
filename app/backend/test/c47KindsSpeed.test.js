// C47-I41-KINDS (REQ-803): the case plan (the Kinds step's wait) lists the model endpoints once per request, not once per model call, and reads
// the use case, the table type, the columns and the Data Filters side by side, not one after the other.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const ORDERS = 'main.s.orders';
const SESSION = { business_name: 'Acme', discovery_type: 'Deep', catalogs: 'main', schemas_str: 's', tables_str: ORDERS, inspire_database_name: 'main.inspire',
  generation_path: '/tmp/out', table_scope: JSON.stringify({}) };
const COLUMNS = [{ column_name: 'region', data_type: 'STRING', ordinal_position: 1 }, { column_name: 'avg_amount', data_type: 'DOUBLE', ordinal_position: 2 },
  { column_name: 'event_date', data_type: 'DATE', ordinal_position: 3 }];
const BODY = { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', use_case_id: 'N01-U01', table: ORDERS };
const PLAN = { case_noun: 'order', case_filter: null, groupings: [{ column: 'region', label: 'By region' }],
  metrics: [{ id: 'avg_amount', label: 'Average amount', column: 'avg_amount', agg: 'avg' }],
  drivers: [{ id: 'risk_avoided', label: 'Avoided', on: true, why: 'x', asks: [{ id: 'n', source: 'data', metric: 'records' }, { id: 'p', source: 'estimate', default: 30, why: 'g' }] }] };
const GROUPED = { rows: [{ g: 'north', records: '1000', days: '365', m_avg_amount: '10' }, { g: 'south', records: '3000', days: '365', m_avg_amount: '20' }] };
const POPULATION = { rows: [{ records: '4000', days: '365' }] };
const LATENCY = 200;

async function run() {
  const made = makeApp({ forwardedToken: 'person-tok', session: SESSION, columns: COLUMNS, sqlLatencyMs: LATENCY,
    responses: { 'GET /api/2.0/serving-endpoints': [{ endpoints: [{ name: 'chat-1', state: { ready: 'READY' }, task: 'llm/v1/chat' }] }],
      'POST /serving-endpoints/chat-1/invocations': [{ choices: [{ message: { content: JSON.stringify(PLAN) } }] }] },
    statements: { 'AS records': (sql) => (sql.includes(' AS g') ? GROUPED : POPULATION) } });
  const srv = await listen(made.app);
  try {
    const t0 = Date.now();
    const resp = await fetch(`${srv.url}/api/inspire/value/case-plan`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'person@example.com' }, body: JSON.stringify(BODY) });
    const data = await resp.json();
    return { status: resp.status, data, ms: Date.now() - t0, made };
  } finally { await srv.close(); }
}

test('case-plan: the model endpoints are listed once for all of the request\'s model calls', async () => {
  const got = await run();
  assert.equal(got.status, 200, JSON.stringify(got.data));
  const invoked = got.made.fetches.filter((f) => /\/invocations$/.test(f.path)).length;
  const listed = got.made.fetches.filter((f) => f.path.split('?')[0] === '/api/2.0/serving-endpoints').length;
  assert.ok(invoked >= 2, `anchor and plan both call the model (${invoked})`);
  assert.equal(listed, 1, `${invoked} model calls, ${listed} endpoint lists`);
});

test('case-plan: the reads before the anchor run side by side (the warehouse waits overlap)', async () => {
  const got = await run();
  assert.equal(got.status, 200, JSON.stringify(got.data));
  const reads = got.made.sqlCalls.length;
  // Serial, each statement waits LATENCY after the one before (about 6 waits). Side by side the first reads share one wait: that wait, the count and the grouped read, plus slack.
  assert.ok(got.ms < 4 * LATENCY + 150, `${reads} statements took ${got.ms} ms`);
});
