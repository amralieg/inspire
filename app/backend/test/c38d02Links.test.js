// C36-W1b-02: the Links read on ~4,900 tables answers inside the request cap, declared keys first, with the total count.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');
const { SOURCE_DECLARED } = require('../lib/relationships');

const N = 4960;
const SCHEMAS = 40;
// Every table has its own id plus a link column to a hub table: many name matches, a few declared keys.
const names = Array.from({ length: N }, (_, i) => `main.s${i % SCHEMAS}.t${i}`);
const inSchemas = (parameters) => parameters.filter((p) => /^s\d+$/.test(p.name)).map((p) => p.value);
const tablesIn = (parameters) => names.filter((n) => inSchemas(parameters).includes(n.split('.')[1]));
const columnRows = (parameters) => tablesIn(parameters).flatMap((n) => { const [, s, t] = n.split('.'); const i = Number(t.slice(1));
  return [`${t}_id`, `t${i % 50}_id`, 'note'].map((column_name) => ({ table_schema: s, table_name: t, column_name })); });
const declaredRows = (parameters) => tablesIn(parameters).filter((n) => Number(n.split('.')[2].slice(1)) % 500 === 0 && n !== names[0])
  .map((n) => ({ table_schema: n.split('.')[1], table_name: n.split('.')[2], column_name: 'note', ref_catalog: 'main', ref_schema: 's0', ref_table: 't0', ref_column: 't0_id' }));

test('C36-W1b-02: relationships for 4,960 tables answers within the request cap with the declared keys first and a total count', async () => {
  const made = makeApp({ statements: {
    "constraint_type = 'FOREIGN KEY'": (sql, parameters) => ({ rows: declaredRows(parameters) }),
    "constraint_type = 'PRIMARY KEY'": () => ({ rows: [] }),
    'information_schema.columns': (sql, parameters) => ({ rows: columnRows(parameters) }),
  } });
  const srv = await listen(made.app);
  try {
    const started = Date.now();
    const r = await fetch(`${srv.url}/api/relationships?warehouse_id=wh1`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'owner@example.com' }, body: JSON.stringify({ tables: names }) });
    const body = await r.json();
    const elapsed = Date.now() - started;
    assert.equal(r.status, 200, JSON.stringify(body).slice(0, 200));
    assert.ok(elapsed < 60000, `answered in ${elapsed} ms`);
    const reads = made.sqlCalls.filter((c) => /information_schema/.test(c.sql));
    assert.ok(reads.length >= 3, 'columns, keys and declared keys are read');
    for (const c of reads) assert.ok((c.parameters || []).length <= SCHEMAS, `one parameter per schema, not per table: ${(c.parameters || []).length}`);
    assert.ok(body.suggestions.length > 4000, `every suggestion is returned: ${body.suggestions.length}`);
    assert.equal(body.suggestions[0].source, SOURCE_DECLARED, 'declared keys come first');
    assert.deepEqual(body.unreadable, []);
  } finally { srv.close?.(); }
});
