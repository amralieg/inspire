const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const GONE = '[TABLE_OR_VIEW_NOT_FOUND] The table or view `gone_cat`.`information_schema`.`columns` cannot be found. SQLSTATE: 42P01';

test('REQ-180: a relationships read over a scope with a vanished catalog names its table, never the information_schema view', async () => {
  const made = makeApp({ statements: {
    'gone_cat`.information_schema': () => { throw new Error(GONE); },
    'information_schema': () => ({ rows: [] }),
  } });
  const srv = await listen(made.app);
  try {
    const r = await fetch(`${srv.url}/api/relationships?warehouse_id=wh1`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'owner@example.com' },
      body: JSON.stringify({ tables: ['main.s.orders', 'gone_cat.sales.items'] }) });
    const text = await r.text();
    assert.ok(r.status >= 400, text.slice(0, 300));
    assert.doesNotMatch(text, /information_schema/);
    assert.match(text, /gone_cat.{1,3}\.?.{0,3}sales.{1,3}\.?.{0,3}items/);
  } finally { srv.close?.(); }
});
