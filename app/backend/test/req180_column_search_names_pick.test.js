const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const GONE = (catalog) => `[TABLE_OR_VIEW_NOT_FOUND] The table or view \`${catalog}\`.\`information_schema\`.\`columns\` cannot be found. SQLSTATE: 42P01`;
const searchApp = () => makeApp({ statements: { 'ILIKE :q': (sql) => {
  if (/`gone`/.test(sql)) throw new Error(GONE('gone'));
  return { rows: [{ table_catalog: 'main', table_schema: 's', table_name: 'orders', column_name: 'brand', data_type: 'STRING' }] };
} } });
async function searchOf(scope) {
  const srv = await listen(searchApp().app);
  try {
    const resp = await fetch(`${srv.url}/api/data-management/columns?warehouse_id=wh1`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-email': ['owner', 'example.com'].join('@') }, body: JSON.stringify({ scope, q: 'brand' }) });
    return { status: resp.status, body: await resp.json() };
  } finally {
    srv.close?.();
  }
}

test('a gone catalog names the picked table, never its information_schema view, and the other catalogs still answer', async () => {
  const { status, body } = await searchOf({ tables: ['main.s.orders', 'gone.sales.orders'] });
  assert.equal(status, 200, JSON.stringify(body));
  assert.deepEqual(body.hits.map((h) => h.table), ['main.s.orders']);
  assert.equal(body.missing.length, 1);
  assert.match(body.missing[0], /gone\.sales\.orders/);
  assert.match(body.missing[0], /catalog gone does not exist/);
  assert.doesNotMatch(body.missing[0], /information_schema/);
});

test('when every picked catalog is gone the error names the picks and is not retryable', async () => {
  const { status, body } = await searchOf({ tables: ['gone.sales.orders'] });
  assert.equal(status, 404);
  assert.match(body.error, /gone\.sales\.orders/);
  assert.doesNotMatch(body.error, /information_schema/);
});

test('a passing fault in one catalog is still an error, not a missing pick', async () => {
  const made = makeApp({ statements: { 'ILIKE :q': () => { throw new Error('the warehouse is busy'); } } });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/data-management/columns?warehouse_id=wh1`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-email': ['owner', 'example.com'].join('@') }, body: JSON.stringify({ scope: { tables: ['main.s.orders'] }, q: 'brand' }) });
    assert.notEqual(resp.status, 200);
    assert.doesNotMatch((await resp.json()).error, /does not exist/);
  } finally {
    srv.close?.();
  }
});
