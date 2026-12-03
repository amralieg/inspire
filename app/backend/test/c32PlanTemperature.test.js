// c32_val1 RC7W-W4-05 (T-VAL-03): Calculate now gave $6.9K, then $72K, for the same inputs. Cause: the value plan, anchor and review model calls
// were sampled at the endpoint default temperature. Every case-plan model call asks for temperature 0, so the same inputs give the same plan.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const COLUMNS = [{ column_name: 'region', data_type: 'STRING', ordinal_position: 1 }, { column_name: 'event_date', data_type: 'DATE', ordinal_position: 2 }];
const SESSION = { business_name: 'Acme', discovery_type: 'Deep', catalogs: 'main', schemas_str: 's', tables_str: 'main.s.t', inspire_database_name: 'main.inspire', generation_path: '/tmp/out', table_scope: JSON.stringify({}) };
const PLAN = { case_noun: 'order', case_filter: null, groupings: [], metrics: [], drivers: [{ id: 'revenue_uplift', label: 'Uplift', on: true, why: 'more sales', asks: [
  { id: 'base_revenue_per_year', source: 'estimate', default: 10000000, why: 'a guess' }, { id: 'uplift_pct', source: 'estimate', default: 5, why: 'a guess' }] }] };
const ANCHOR = { low: 100000, high: 5000000, typical: 500000, business_revenue_estimate: 200000000, reason: 'a typical uplift' };
const REVIEW = { approved: true, amount: 500000, reason: 'plausible for this business' };
const DESCRIBED = { explanation: 'A fixed amount per record.', value: { method: 'fixed', amount: 120, currency: 'USD' } };
const ENDPOINTS = { 'GET /api/2.0/serving-endpoints': [{ endpoints: [{ name: 'chat-new', state: { ready: 'READY' }, task: 'llm/v1/chat' }] }] };

const modelSeen = (temps) => ({ path: p, body }) => {
  if (!p.endsWith('/chat-new/invocations')) return undefined;
  const first = String(body.messages[0].content);
  temps.push(body.temperature);
  const out = /^You anchor/.test(first) ? ANCHOR : /^You review/.test(first) ? REVIEW : PLAN;
  return [{ choices: [{ finish_reason: 'stop', message: { content: JSON.stringify(out) } }] }, 200];
};

async function post(workspace, path, body) {
  const made = makeApp({ forwardedToken: 'person-tok', session: SESSION, columns: COLUMNS, workspace, responses: ENDPOINTS,
    statements: { 'AS records': { rows: [{ g: 'north', records: '1000', days: '365', records_total: '1000' }] } } });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'p@example.com' }, body: JSON.stringify(body) });
    return { status: resp.status, data: await resp.json() };
  } finally {
    await srv.close();
  }
}

const casePlan = (workspace) => post(workspace, '/api/inspire/value/case-plan',
  { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', use_case_id: 'N01-U01', table: 'main.s.t' });

test('every model call of the case plan asks for temperature 0 (must-fail on the base)', async () => {
  const temps = [];
  const got = await casePlan(modelSeen(temps));
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.ok(temps.length >= 2, `model calls: ${temps.length}`);
  assert.deepEqual([...new Set(temps)], [0]);
});
