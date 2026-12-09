// D-C52-19: the value case-plan's anchor and factor top-up calls ask a reasoning model for reasoning_effort low; the plan and review calls do not.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const ORDERS = 'main.s.orders';
const SESSION = { business_name: 'Acme', discovery_type: 'Deep', catalogs: 'main', schemas_str: 's', tables_str: ORDERS, inspire_database_name: 'main.inspire',
  generation_path: '/tmp/out', table_scope: JSON.stringify({}) };
const COLUMNS = [{ column_name: 'region', data_type: 'STRING', ordinal_position: 1 }, { column_name: 'event_date', data_type: 'DATE', ordinal_position: 2 }];
const BODY = { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', use_case_id: 'N01-U01', table: ORDERS };
const ENDPOINTS = [{ endpoints: [{ name: 'slot-one', task: 'llm/v1/chat', state: { ready: 'READY' }, config: { served_entities: [{ name: 'gpt-6-astra', foundation_model: { name: 'gpt-6-astra' } }] } }] }];
const chat = (obj) => [{ choices: [{ message: { content: JSON.stringify(obj) } }] }];
const kindOf = (body) => { const t = body.messages[0].content; return /^You anchor/.test(t) ? 'anchor' : /^You review/.test(t) ? 'review' : /^You name further/.test(t) ? 'topup' : 'plan'; };
const PLAN = { case_noun: 'order', case_filter: null, groupings: [{ column: 'region', label: 'By region' }], metrics: [],
  drivers: [{ id: 'revenue_uplift', label: 'Uplift', on: true, why: 'more sales', asks: [
    { id: 'base_revenue_per_year', source: 'estimate', default: 600000, why: 'a guess' }, { id: 'uplift_pct', source: 'estimate', default: 100, why: 'a guess' }] }] };
const ANCHOR = { low: 200000, high: 2000000, typical: 600000, business_revenue_estimate: 5e9, reason: 'mid size', economic_trend: null,
  economic_factors: [{ id: 'inflation', label: 'Inflation', why: 'costs', likely_pct: 2, min_pct: 1, max_pct: 3 }] };

test('anchor and top-up requests carry reasoning_effort low; plan and review requests carry none', async () => {
  const seen = [];
  const workspace = ({ path, method, body }) => {
    if (method !== 'POST' || !path.includes('/invocations')) return undefined;
    const kind = kindOf(body);
    seen.push({ kind, effort: body.reasoning_effort });
    if (kind === 'anchor') return chat(ANCHOR);
    if (kind === 'plan') return chat(PLAN);
    if (kind === 'review') return chat({ approved: true, amount: 600000, reason: 'ok' });
    return chat({ economic_factors: [] });
  };
  const made = makeApp({ forwardedToken: 'person-tok', session: SESSION, columns: COLUMNS, workspace, responses: { 'GET /api/2.0/serving-endpoints': ENDPOINTS },
    statements: { 'AS records': () => ({ rows: [{ records: '4000', days: '365' }] }) } });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/value/case-plan`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'person@example.com' }, body: JSON.stringify(BODY) });
    assert.equal(resp.status, 200);
  } finally { await srv.close(); }
  const by = (k) => seen.filter((s) => s.kind === k);
  assert.ok(by('anchor').length && by('plan').length && by('review').length && by('topup').length, JSON.stringify(seen));
  for (const s of [...by('anchor'), ...by('topup')]) assert.equal(s.effort, 'low', JSON.stringify(s));
  for (const s of [...by('plan'), ...by('review')]) assert.equal(s.effort, undefined, JSON.stringify(s));
});
