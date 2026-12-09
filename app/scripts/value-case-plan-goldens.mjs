#!/usr/bin/env node
// REQ-AUD-01d (G2): the shared goldens of the value case plan. Each case drives the REAL Express routes (POST /api/inspire/value/case-plan, then
// valueWorker's steps: initialAnswers, bodyOf, POST /api/inspire/value/preview, PUT /api/inspire/value/answers) with a stubbed warehouse and a scripted
// model, and records every model prompt, every reply, every statement's rows and the final appended row.
// The Python port of the Discover job must reproduce each prompt byte for byte and the final row exactly (app/agent/tests/test_req_aud01d_value_golden.py).
//   node app/scripts/value-case-plan-goldens.mjs            write app/shared/value_case_plan_fixtures.json
//   node app/scripts/value-case-plan-goldens.mjs --check    exit 1 when the committed file differs from what the routes give now
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { CASE_PLAN_ROUTE, PREVIEW_ROUTE, bodyOf, initialAnswers } = require('../frontend/src/lib/valueWizard.js'); // as the backend does (valueTotals): no react is loaded
const { makeApp, listen } = require('../backend/test/support/implementApp');
const OUT = fileURLToPath(new URL('../shared/value_case_plan_fixtures.json', import.meta.url));

const TABLE = 'main.s.orders';
const SCOPE = { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42' };
const SESSION = { business_name: 'Acme', discovery_type: 'Deep', catalogs: 'main', schemas_str: 's', tables_str: TABLE, inspire_database_name: 'main.inspire',
  generation_path: '/tmp/out', table_scope: JSON.stringify({}) };
const COLUMNS = [
  { column_name: 'region', data_type: 'STRING', ordinal_position: 1 }, { column_name: 'status', data_type: 'STRING', ordinal_position: 2 },
  { column_name: 'avg_amount', data_type: 'DOUBLE', ordinal_position: 3 }, { column_name: 'event_date', data_type: 'DATE', ordinal_position: 4 },
];
const UNDATED = COLUMNS.filter((c) => c.column_name !== 'event_date');
const GROUPED = (amount) => [{ g: 'north', records: '1000', days: '365', m_avg_amount: String(amount) }, { g: 'south', records: '3000', days: '365', m_avg_amount: String(amount * 2) }];
const POPULATION = { records: '4000', days: '365' };
const FACTORS = [
  { id: 'fuel_price', label: 'Fuel price', why: 'moves operating cost', likely_pct: 5, min_pct: -10, max_pct: 20 },
  { id: 'interest_rate', label: 'Interest rate', why: 'moves demand', likely_pct: 2, min_pct: -5, max_pct: 8 },
  { id: 'wage_growth', label: 'Wage growth', why: 'moves labour cost', likely_pct: 3, min_pct: 0, max_pct: 6 },
  { id: 'freight_cost', label: 'Freight cost', why: 'moves delivery cost', likely_pct: 4, min_pct: -5, max_pct: 12 },
];
const anchorOf = (extra = {}) => ({ low: 1000000, high: 30000000, typical: 10000000, business_revenue_estimate: 2000000000, reason: 'a mid sized business', economic_trend: 'stable',
  economic_factors: FACTORS, ...extra });
const modelPlan = (extra = {}) => ({
  case_noun: 'fraud case', case_filter: null, groupings: [{ column: 'region', label: 'By region' }],
  metrics: [{ id: 'avg_amount', label: 'Average amount', column: 'avg_amount', agg: 'avg' }],
  drivers: [{ id: 'risk_avoided', label: 'Fraud avoided', on: true, why: 'fewer losses', asks: [
    { id: 'incidents_per_year', source: 'data', metric: 'records' }, { id: 'cost_per_incident', source: 'data', metric: 'avg_amount' },
    { id: 'reduction_pct', source: 'estimate', default: 30, why: 'a guess' }] }],
  ...extra });
// A plan priced from money estimates only, so a reviewer's different amount can be reached by scaling them.
const moneyPlan = () => modelPlan({ drivers: [{ id: 'productivity', label: 'Analyst time', on: true, why: 'faster reviews', asks: [
  { id: 'headcount', source: 'estimate', default: 100, why: 'the review team' }, { id: 'cost_per_person_year', source: 'estimate', default: 100000, why: 'cost of one person' },
  { id: 'gain_pct', source: 'estimate', default: 30, why: 'a guess' }] }] });
const ok = (name, body) => ({ name, status: 200, content: JSON.stringify(body) });
const down = (name) => ({ name, status: 403, content: JSON.stringify({ message: 'denied' }) });
const review = (approved, amount) => ok('review', { approved, amount, reason: approved ? 'plausible' : 'too far from the likely value' });

// Each case: the request, the stubbed data, the scripted replies in call order, and what it must show (checked, so a case is what its name says).
const CASES = [
  { name: 'approved_in_range', amount: 8000, replies: [ok('anchor', anchorOf()), ok('plan', modelPlan()), review(true, 0)],
    expect: { status: 200, calculated: true, check: false, tuned: false } },
  { name: 'outside_range_then_retried', amount: 8000, replies: [ok('anchor', anchorOf({ low: 100, high: 200000, typical: 150000 })), ok('plan', modelPlan()),
    ok('plan', modelPlan({ drivers: [{ id: 'risk_avoided', label: 'Fraud avoided', on: true, why: 'fewer losses', asks: [{ id: 'incidents_per_year', source: 'data', metric: 'records' },
      { id: 'cost_per_incident', source: 'data', metric: 'avg_amount' }, { id: 'reduction_pct', source: 'estimate', default: 0.1, why: 'a small guess' }] }] })), review(true, 0)],
    expect: { status: 200, retried: true } },
  { name: 'review_not_approved', amount: 8000, replies: [ok('anchor', anchorOf()), ok('plan', modelPlan()), review(false, 0)],
    expect: { status: 200, calculated: false, check: true } },
  { name: 'reviewer_amount_tuned_then_approved', amount: 8000, replies: [ok('anchor', anchorOf()), ok('plan', moneyPlan()), review(false, 8000000), review(true, 0)],
    expect: { status: 200, tuned: true } },
  { name: 'no_model_defaults', amount: 8000, replies: [down('anchor'), down('plan')], expect: { status: 200, model: false, calculated: false } },
  { name: 'no_date_column_period_assumed', amount: 8000, columns: UNDATED, replies: [ok('anchor', anchorOf()), ok('plan', modelPlan()), review(true, 0)],
    expect: { status: 200, assumed: true } },
  { name: 'zero_records_no_row', amount: 8000, population: { records: '0', days: '0' }, grouped: [], replies: [ok('anchor', anchorOf()), ok('plan', modelPlan())],
    expect: { status: 200, row: false } },
  { name: 'scope_filter', amount: 8000, request: { scope: { filters: [{ column: 'region', op: 'in', values: ['north', 'south'] }] } }, replies: [ok('anchor', anchorOf()), ok('plan', modelPlan()), review(true, 0)],
    expect: { status: 200, scoped: true } },
  { name: 'non_usd_currency', amount: 8000, request: { currency: 'AED' }, replies: [ok('anchor', anchorOf({ low: 3600000, high: 110000000, typical: 36000000 })), ok('plan', modelPlan()), review(true, 0)],
    expect: { status: 200, currency: 'AED' } },
  { name: 'factor_topup', amount: 8000, replies: [ok('anchor', anchorOf({ economic_factors: FACTORS.slice(0, 2) })),
    ok('factor_topup', { economic_factors: FACTORS.slice(1) }), ok('plan', modelPlan()), review(true, 0)], expect: { status: 200 } },
];

const nameOfPrompt = (messages) => {
  const first = String(messages[0].content).split('\n')[0];
  const known = [['You plan how to put a value', 'plan'], ['You anchor the yearly value', 'anchor'], ['You name further outside signals', 'factor_topup'], ['You review the yearly value', 'review']];
  const hit = known.find(([lead]) => first.startsWith(lead));
  if (!hit) throw new Error(`unknown prompt: ${first}`);
  return hit[1];
};

// The statement kinds the Python spark double keys its rows by.
const kindOfSql = (sql) => (sql.includes(' AS g') ? 'grouped' : 'count');

async function runCase(c) {
  const columns = c.columns || COLUMNS;
  const queue = [...c.replies];
  const rows = c.grouped || GROUPED(c.amount);
  const population = c.population || POPULATION;
  const statements = {
    'AS records': (sql) => ({ rows: kindOfSql(sql) === 'grouped' ? rows : [population] }),
    __inspire_value_answers: (sql) => (sql.startsWith('INSERT') ? { rows: [] } : { rows: [{ latest: null }] }),
  };
  // The scripted replies, handed out in call order: implementApp calls a function response once per model call.
  const responses = { 'GET /api/2.0/serving-endpoints': [{ endpoints: [{ name: 'chat-1', state: { ready: 'READY' }, task: 'llm/v1/chat' }] }] };
  responses['POST /serving-endpoints/chat-1/invocations'] = () => {
    const next = queue.shift();
    if (!next) throw new Error(`${c.name}: the model was asked more often than scripted`);
    return next.status === 200 ? [{ choices: [{ message: { content: next.content } }] }, 200] : [JSON.parse(next.content), next.status];
  };
  const made = makeApp({ forwardedToken: 'person-tok', session: SESSION, columns, responses, statements });
  const srv = await listen(made.app);
  const send = async (method, route, body) => {
    const resp = await fetch(`${srv.url}${route}`, { method, headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'person@example.com' }, body: JSON.stringify(body) });
    return { status: resp.status, data: await resp.json() };
  };
  try {
    const request = { ...SCOPE, use_case_id: 'N01-U01', table: TABLE, ...(c.request || {}) };
    const got = await send('POST', CASE_PLAN_ROUTE, request);
    const out = { name: c.name, input: { request, session: SESSION, use_case: made.state.useCase, columns, count_rows: [population], grouped_rows: rows }, status: got.status };
    if (got.status === 200 && !got.data.skipped) {
      // valueWorker (frontend/src/lib/valueBulk.js): the run's currency, the defaults, the preview of the review's total, then the same save as Calculate.
      const { plan } = got.data;
      const answers = initialAnswers(plan, request.currency ? { shape: 2, currency: request.currency } : null);
      const check = plan.value_check || null;
      const body = bodyOf(plan, answers, Boolean(plan.model) && !check);
      const previewed = plan.review ? (await send('POST', PREVIEW_ROUTE, body)).data.yearly?.total : null;
      const sent = { ...body.answers, ...(plan.model ? {} : { source: 'defaults' }), plan: { ...body.plan, ...(previewed ? { review: { ...plan.review, accepted_amount: previewed.amount } } : {}) } };
      const saved = await send('PUT', '/api/inspire/value/answers', { ...SCOPE, use_case_id: 'N01-U01', table: TABLE, answers: sent });
      assert.equal(saved.status, 200, JSON.stringify(saved.data));
      const insert = made.sqlCalls.find((s) => s.sql.startsWith('INSERT INTO') && s.sql.includes('__inspire_value_answers'));
      const bound = Object.fromEntries(insert.parameters.map((p) => [p.name, p.value]));
      const names = /VALUES \((.*)\)\s*$/s.exec(insert.sql)[1].split(', ').map((v) => v.trim().slice(1));
      Object.assign(out, { plan, answers_sent: sent, preview_total: previewed, row: { answers: JSON.parse(bound[names[3]]), yearly: JSON.parse(bound[names[4]]), version: Number(bound[names[2]]) } });
    } else {
      Object.assign(out, { error: got.data.error || got.data.message || got.data.reason || null, ...(got.data.skipped ? { skipped: got.data.code } : {}), row: null });
    }
    out.prompts = made.fetches.filter((f) => f.path.includes('/invocations')).map((f) => {
      const { messages, max_tokens } = JSON.parse(f.opts.body);
      return { name: nameOfPrompt(messages), messages, max_tokens };
    });
    out.replies = c.replies.slice(0, out.prompts.length);
    assert.deepEqual(out.prompts.map((p) => p.name), out.replies.map((r) => r.name), `${c.name}: the scripted replies and the prompts disagree`);
    assert.equal(queue.length, 0, `${c.name}: a scripted reply was never asked for`);
    out.statements = made.sqlCalls.filter((s) => s.sql.includes('AS records')).map((s) => ({ kind: kindOfSql(s.sql), parameters: (s.parameters || []).map((p) => ({ name: p.name, value: p.value })) }));
    return out;
  } finally {
    await srv.close();
  }
}

function checkExpect(c, got) {
  const e = c.expect;
  assert.equal(got.status, e.status, `${c.name}: status ${got.status} ${got.error || ''}`);
  if (e.row === false) return assert.equal(got.row, null);
  const plan = got.plan;
  if (e.calculated !== undefined) assert.equal(got.row.answers.calculated, e.calculated, `${c.name}: calculated`);
  if (e.check !== undefined) assert.equal(Boolean(plan.value_check), e.check, `${c.name}: value_check`);
  if (e.tuned !== undefined || e.tuned === true) assert.equal(Boolean(plan.review && plan.review.tuned), e.tuned, `${c.name}: tuned`);
  if (e.retried) assert.equal(got.prompts.filter((p) => p.name === 'plan').length, 2, `${c.name}: retried`);
  if (e.model === false) assert.ok(!plan.model && got.row.answers.source === 'defaults', `${c.name}: defaults`);
  if (e.assumed) assert.equal(plan.period_assumed, true, `${c.name}: period_assumed`);
  if (e.scoped) assert.ok(plan.scope, `${c.name}: scope`);
  if (e.currency) assert.equal(got.row.answers.currency, e.currency, `${c.name}: currency`);
  return undefined;
}

export async function build() {
  const cases = [];
  for (const c of CASES) {
    const got = await runCase(c);
    checkExpect(c, got);
    cases.push(got);
  }
  return `${JSON.stringify({ about: 'REQ-AUD-01d goldens, written by app/scripts/value-case-plan-goldens.mjs from the real routes; do not edit by hand', cases }, null, 1)}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const text = await build();
  if (process.argv.includes('--check')) {
    if (readFileSync(OUT, 'utf8') !== text) {
      console.error('value_case_plan_fixtures.json is stale: run node app/scripts/value-case-plan-goldens.mjs and commit it');
      process.exit(1);
    }
    console.log('value_case_plan_fixtures.json is current');
  } else {
    writeFileSync(OUT, text);
    console.log(`wrote ${OUT}`);
  }
  process.exit(0);
}
