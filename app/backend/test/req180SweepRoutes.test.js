const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { makeApp, listen } = require('./support/implementApp');

const GONE = '[TABLE_OR_VIEW_NOT_FOUND] The table or view `gone_cat`.`information_schema`.`tables` cannot be found. SQLSTATE: 42P01';
const H = { 'Content-Type': 'application/json', 'x-forwarded-email': 'owner@example.com' };
const PICK_PROBLEM = pathToFileURL(path.join(__dirname, '../../frontend/src/lib/pickProblem.js')).href;

const ROUTES = [
  ['columns', 'GET', '/api/inspire/implement/columns?warehouse_id=wh1&table=gone_cat.sales.items'],
  ['describe-focus', 'POST', '/api/inspire/implement/describe-focus?warehouse_id=wh1', { description: 'big orders', tables: ['gone_cat.sales.items'] }],
];

async function call(statements, [, method, url, body]) {
  const srv = await listen(makeApp({ statements }).app);
  try {
    const r = await fetch(srv.url + url, { method, headers: H, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, text: await r.text() };
  } finally { srv.close?.(); }
}

for (const route of ROUTES) {
  test(`REQ-180: ${route[0]} over a vanished catalog names the picked table, never information_schema, and Data Filters shows no Try again`, async () => {
    const got = await call({ 'gone_cat`.information_schema': () => { throw new Error(GONE); }, information_schema: () => ({ rows: [] }) }, route);
    assert.equal(got.status, 400, got.text);
    assert.doesNotMatch(got.text, /information_schema/);
    assert.match(got.text, /gone_cat\.sales\.items has no columns go\/inspire can read\. It was dropped or renamed/);
    const { permanentPickProblem } = await import(PICK_PROBLEM);
    assert.equal(permanentPickProblem(JSON.parse(got.text).error), 'missing');
  });
}

test('REQ-180: a metric view picked in Data Filters is a neutral note the person cannot retry, not a SQL error', async () => {
  const got = await call({ 'information_schema.tables': () => ({ rows: [{ table_type: 'METRIC_VIEW' }] }), information_schema: () => ({ rows: [] }) }, ROUTES[0]);
  assert.equal(got.status, 400, got.text);
  assert.match(got.text, /gone_cat\.sales\.items is a metric view, so go\/inspire leaves it out of Data Management/);
  assert.doesNotMatch(got.text, /information_schema|SQL/);
  const { permanentPickProblem } = await import(PICK_PROBLEM);
  assert.equal(permanentPickProblem(JSON.parse(got.text).error), 'metric_view');
});
