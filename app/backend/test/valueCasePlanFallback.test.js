// REQ-448 (D3): the fallback plan counts nothing on its own; a model that is not reachable gives a plan with no invented money.
const test = require('node:test');
const assert = require('node:assert/strict');
const VCP = require('../lib/valueCasePlan');
const { makeApp, listen } = require('./support/implementApp');

const COLUMNS = [
  { column_name: 'region', data_type: 'STRING', ordinal_position: 1 }, { column_name: 'event_date', data_type: 'DATE', ordinal_position: 2 },
];

test('every driver of the fallback plan is off', () => {
  assert.ok(VCP.fallbackPlan(COLUMNS).drivers.every((d) => d.on === false));
});

test('the live bug: the fallback plan over 1,825,000 records a year is worth 0, not $638.96M', () => {
  const plan = { ...VCP.fallbackPlan(COLUMNS), groups: [{ g: 'Other', records_per_year: 1825000, metrics: {} }] };
  const got = VCP.yearlyOf(plan, { currency: 'USD', attribution_pct: 100, drivers: {} });
  assert.equal(got.yearly.total.amount, 0);
});

const SESSION = { business_name: 'Acme', discovery_type: 'Deep', catalogs: 'main', schemas_str: 's', tables_str: 'main.s.t', inspire_database_name: 'main.inspire', generation_path: '/tmp/out', table_scope: JSON.stringify({}) };
async function planWith(responses) {
  const made = makeApp({ forwardedToken: 'person-tok', session: SESSION, columns: COLUMNS, responses,
    statements: { 'AS records': { rows: [{ g: 'north', records: '1000', days: '365', records_total: '1000' }] } } });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/value/case-plan`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'p@example.com' },
      body: JSON.stringify({ inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', use_case_id: 'N01-U01', table: 'main.s.t' }) });
    return { status: resp.status, data: await resp.json() };
  } finally {
    await srv.close();
  }
}

test('case-plan route: a denied model and no endpoint both give model null and a plain model_reason', async () => {
  const denied = await planWith({ 'GET /api/2.0/serving-endpoints': [{ endpoints: [{ name: 'chat-1', state: { ready: 'READY' }, task: 'llm/v1/chat' }] }], 'POST /serving-endpoints/chat-1/invocations': [{ message: 'denied' }, 403] });
  const none = await planWith({ 'GET /api/2.0/serving-endpoints': [{}] });
  for (const got of [denied, none]) {
    assert.equal(got.status, 200, JSON.stringify(got.data));
    assert.equal(got.data.plan.model, null);
    assert.equal(typeof got.data.plan.model_reason, 'string');
    assert.ok(got.data.plan.model_reason.length > 0);
    assert.equal(got.data.plan.drivers.filter((d) => d.on).length, 1, 'REQ-594h: the default plan ticks one kind');
    assert.equal(got.data.plan.basis, 'defaults');
  }
});

// C72-VALUE-NODATA: the model's case_filter names the use case's entity (a concept), which is not a value stored in the table. A filter that empties a table with rows
// is a guess, not "no records": the plan reads the whole table and returns the guess as suggested_filter.
test('C72-VALUE-NODATA: a model filter that matches no row does not empty the plan of a table with rows', async () => {
  const filtered = JSON.stringify({ case_noun: 'widget candidate', case_filter: { column: 'region', op: '=', value: 'widget candidate' }, groupings: [], metrics: [], drivers: [] });
  const made = makeApp({ forwardedToken: 'person-tok', session: SESSION, columns: COLUMNS,
    workspace: ({ path: p, body }) => {
      if (!p.endsWith('/chat-1/invocations')) return undefined;
      const first = String(body.messages[0].content);
      if (/^You (anchor|review)/.test(first)) return [{ choices: [{ message: { content: '{}' } }] }, 200];
      return [{ choices: [{ finish_reason: 'stop', message: { content: filtered } }] }, 200];
    },
    responses: { 'GET /api/2.0/serving-endpoints': [{ endpoints: [{ name: 'chat-1', state: { ready: 'READY' }, task: 'llm/v1/chat' }] }] },
    statements: {
      ' AS g': (_sql, parameters) => ({ rows: JSON.stringify(parameters || []).includes('widget candidate') ? [] : [{ g: 'All', records: '1000' }] }),
      'AS records': (_sql, parameters) => ({ rows: [{ records: JSON.stringify(parameters || []).includes('widget candidate') ? '0' : '1000', days: '365' }] }),
    } });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/value/case-plan`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'p@example.com' },
      body: JSON.stringify({ inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', use_case_id: 'N01-U01', table: 'main.s.t' }) });
    const data = await resp.json();
    assert.equal(resp.status, 200, JSON.stringify(data));
    assert.notEqual(data.skipped, true, 'a table with rows is never "found no records"');
    assert.equal(data.plan.case_filter, null);
    assert.equal(data.plan.suggested_filter.value, 'widget candidate');
    assert.ok(data.plan.groups.length > 0);
  } finally {
    await srv.close();
  }
});

test('C72-VALUE-NODATA: a table with no rows is skipped but carries a manual plan of editable estimates, so the wizard goes on', async () => {
  const made = makeApp({ forwardedToken: 'person-tok', session: SESSION, columns: COLUMNS,
    statements: { ' AS g': { rows: [] }, 'AS records': { rows: [{ records: '0', days: null }] } } });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/value/case-plan`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'p@example.com' },
      body: JSON.stringify({ inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', use_case_id: 'N01-U01', table: 'main.s.t' }) });
    const data = await resp.json();
    assert.equal(data.code, 'no_records');
    assert.equal(data.plan, undefined);
    const plan = data.manual_plan;
    assert.deepEqual(plan.groups, []);
    assert.ok(plan.days > 0 && plan.drivers.some((d) => d.on));
    assert.ok(plan.drivers.every((d) => d.asks.every((a) => a.source === 'estimate')), 'every ask is an editable estimate');
  } finally {
    await srv.close();
  }
});
