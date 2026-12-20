// REQ-593d: the App reads a source table's schema, columns and sample rows as the signed-in person; the App service principal only reads
// the tables the App owns. The measured per-year value scales a sample to every eligible record of the SOURCE table, so those two reads
// (its columns and its eligible count) must carry the person's token, never the App's.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const ORDERS = 'main.s.orders';
const APP_TOKEN = 'tok';
const PERSON = 'person-tok';
const SESSION = { business_name: 'Acme', discovery_type: 'Deep', catalogs: 'main', schemas_str: 's', tables_str: ORDERS, inspire_database_name: 'main.inspire',
  generation_path: '/tmp/out', table_scope: JSON.stringify({}) };
const COLUMNS = [{ column_name: 'amount', data_type: 'DOUBLE', ordinal_position: 1 }, { column_name: 'order_date', data_type: 'DATE', ordinal_position: 2 }];
const SPEC = JSON.stringify({ use_case_name: 'Churn App', config: { result_table: 'main.s.orders_out' } });
const ROUTE = '/api/inspire/value/yearly?inspire_database=main.inspire&warehouse_id=wh1&session_id=42';

const appWith = (extra = {}) => makeApp({
  session: SESSION, columns: COLUMNS, forwardedToken: PERSON,
  moneySummary: [{ records: '100', kpi_name: 'revenue', kpi_direction: 'increase', kpi_unit: 'USD', impact_kind: 'money' }],
  statements: {
    '__inspire_value_ledger': { rows: [{ part: 'stake', use_case_id: 'N01-U01', kind: 'money', currency: 'USD', unit: null, amount: '1000', measured: '1' }] },
    'PARTITION BY use_case_id ORDER BY spec_version': { rows: [{ use_case_id: 'N01-U01', spec: SPEC }] },
    'SELECT id, primary_table FROM': { rows: [{ id: 'N01-U01', primary_table: ORDERS }] },
    'AS eligible': { rows: [{ eligible: '10000', days: '90' }] },
  },
  ...extra,
});

async function get(made, headers = {}) {
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}${ROUTE}`, { headers });
    return { status: resp.status, data: await resp.json() };
  } finally {
    await srv.close();
  }
}

// A read of the source table: its columns (information_schema) or its eligible count.
const sourceReads = (made) => made.sqlCalls.filter((c) => /AS eligible|information_schema\.columns/i.test(c.sql) && /orders/i.test(`${c.sql} ${JSON.stringify(c.parameters || '')}`));

test('REQ-593d: the measured yearly value reads the source table columns and eligible count with the person token, never the App token', async () => {
  const made = appWith();
  const got = await get(made);
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.ok(got.data.use_cases['N01-U01'], 'the person can read the table, so the value is shown');
  const reads = sourceReads(made);
  assert.ok(reads.length >= 2, `both source reads happened: ${JSON.stringify(made.sqlCalls.map((c) => c.sql.slice(0, 60)))}`);
  assert.deepEqual(reads.filter((c) => c.token !== PERSON).map((c) => `${c.token}: ${c.sql.slice(0, 80)}`), [], 'a source read went out with the App token');
  assert.ok(!reads.some((c) => c.token === APP_TOKEN));
});

test('REQ-593d: a person who cannot read the source table gets no value, so the App principal never shows it for them', async () => {
  const made = appWith({ sqlDeniedFor: { [PERSON]: { 'information_schema.columns': '[INSUFFICIENT_PERMISSIONS] User does not have SELECT on Table main.s.orders.', 'AS eligible': '[INSUFFICIENT_PERMISSIONS] User does not have SELECT on Table main.s.orders.' } } });
  const got = await get(made);
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.equal(got.data.use_cases['N01-U01'], undefined, 'no figure derived from a table the person cannot read');
  assert.ok(!sourceReads(made).some((c) => c.token === APP_TOKEN), 'no source read fell back to the App principal');
});

test('REQ-593d: with no signed-in person token the source table is not read at all', async () => {
  const made = appWith({ forwardedToken: '', tokenKind: 'app' });
  const got = await get(made);
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.equal(got.data.use_cases['N01-U01'], undefined);
  assert.deepEqual(sourceReads(made), [], 'the App token never reads the source table');
});

// Class guard: a handler that reads a source table's columns or eligible count with req.dbToken must be a person-identity route, or take the
// person token itself (measuredYearlyOf does, through personTokenOf). New App-identity routes cannot read source metadata with the App token.
test('REQ-593d: no App-identity route reads source columns or eligible counts with req.dbToken (closing scan)', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const RP = require('../lib/routePolicy');
  const re = /\bapp\.(get|post|put|patch|delete|all)\(\s*(['"`])((?:(?!\2)[^\n])*)\2/g;
  const offenders = [];
  for (const file of ['server.js', 'implementRoutes.js']) {
    const text = fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
    const found = [...text.matchAll(re)];
    found.forEach((m, i) => {
      const key = RP.routeKey(m[1], m[3]);
      const body = text.slice(m.index, (found[i + 1] || { index: text.length }).index);
      if (RP.identityFor(key) === 'app' && /(columnsStatement|eligibleSql)[\s\S]{0,200}req\.dbToken|req\.dbToken[\s\S]{0,120}(columnsStatement|eligibleSql)/.test(body)) offenders.push(`${file} ${key}`);
    });
  }
  assert.deepEqual(offenders, []);
  // The shared helper the App-identity value routes call reads the source with the person token.
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'implementRoutes.js'), 'utf8');
  const helper = src.slice(src.indexOf('async function measuredYearlyOf'), src.indexOf('const got = await mapLimit(ids, 4, oneOf)'));
  assert.doesNotMatch(helper, /sqlRows\(req\.dbHost, req\.dbToken, warehouseId, asked\)/);
});

// PUT /value/answers is an App-identity route; its estimate (estimateYearly, a helper) reads the source columns, the table type and a money sample.
// Every one of those reads goes out with the signed-in person's token, and with no person token no figure is saved.
const PUT_ANSWERS = { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', use_case_id: 'N01-U01', table: ORDERS,
  answers: { currency: 'USD', attribution_pct: 100, money: { value: { method: 'fixed', amount: 5, currency: 'USD' } } } };

async function putAnswers(made, body = PUT_ANSWERS) {
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/value/answers`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'person@example.com' }, body: JSON.stringify(body) });
    return { status: resp.status, data: await resp.json().catch(() => ({})) };
  } finally {
    await srv.close();
  }
}
const putSourceReads = (made) => made.sqlCalls.filter((c) => /information_schema|AS eligible|stake/i.test(c.sql) && /orders/i.test(`${c.sql} ${JSON.stringify(c.parameters || '')}`) && !/__inspire/.test(c.sql));

test('REQ-593d: PUT /value/answers reads the source type, columns and money sample with the person token, never the App token', async () => {
  const made = makeApp({ session: SESSION, columns: COLUMNS, forwardedToken: PERSON, tokenKind: 'app',
    statements: { 'MAX(version)': { rows: [{ latest: null }] }, 'AS sampled': { rows: [{ currency: 'USD', stake: '500', sampled: '100', eligible: '10000', days: '90' }] } } });
  const got = await putAnswers(made);
  assert.equal(got.status, 200, JSON.stringify(got.data));
  const reads = putSourceReads(made);
  assert.ok(reads.length >= 2, `source reads happened: ${JSON.stringify(made.sqlCalls.map((c) => `${c.token}: ${c.sql.slice(0, 60)}`))}`);
  assert.deepEqual(reads.filter((c) => c.token !== PERSON).map((c) => `${c.token}: ${c.sql.slice(0, 80)}`), [], 'a source read went out with the App token');
});

test('REQ-593d: PUT /value/answers with no person token reads no source table and saves no figure', async () => {
  const made = makeApp({ session: SESSION, columns: COLUMNS, forwardedToken: '', tokenKind: 'app', statements: { 'MAX(version)': { rows: [{ latest: null }] } } });
  const got = await putAnswers(made);
  assert.equal(got.status, 401, JSON.stringify(got.data));
  assert.deepEqual(putSourceReads(made), [], 'the App token never reads the source table');
  assert.ok(!made.sqlCalls.some((c) => /^INSERT/i.test(c.sql)), 'no figure was saved');
});

test('REQ-593d: PUT /value/answers for a person who cannot read the table saves no figure', async () => {
  const denied = '[INSUFFICIENT_PERMISSIONS] User does not have SELECT on Table main.s.orders.';
  const made = makeApp({ session: SESSION, columns: COLUMNS, forwardedToken: PERSON, tokenKind: 'app', statements: { 'MAX(version)': { rows: [{ latest: null }] } },
    sqlDeniedFor: { [PERSON]: { 'information_schema.columns': denied } } });
  const got = await putAnswers(made);
  assert.notEqual(got.status, 200, JSON.stringify(got.data));
  assert.ok(!putSourceReads(made).some((c) => c.token === APP_TOKEN), 'no source read fell back to the App principal');
  assert.ok(!made.sqlCalls.some((c) => /^INSERT/i.test(c.sql)), 'no figure was saved');
});

// Class guard over helpers: every source-reading function (columnsStatement, tableTypeStatement, eligibleSql, moneyYearlySampleSql) that estimateYearly
// and the value helpers reach reads with a person token, not req.dbToken.
test('REQ-593d: estimateYearly and appReadToken read the source with the person token (closing scan over helpers)', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'implementRoutes.js'), 'utf8');
  const from = src.indexOf('async function estimateYearly');
  const body = src.slice(from, src.indexOf('const estimateFailure', from));
  assert.doesNotMatch(body, /req\.dbToken/);
  const helper = src.slice(src.indexOf('function appReadToken'), src.indexOf('function appReadToken') + 300);
  assert.match(helper, /personTokenOf\(req\)/);
});
