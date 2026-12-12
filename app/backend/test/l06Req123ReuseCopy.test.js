// REQ-123 (c63 lane 06 pin): an earlier copy of a sample in the target schema is reused, never a "Could not copy ... already exists" failure.
// The fake warehouse keeps the tables it created and refuses a plain CREATE TABLE on one that is already there, like Unity Catalog does.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createSourceAccess } = require('../lib/sourceAccess');

function warehouse() {
  const tables = new Set();
  const ran = [];
  const executeSql = async (_host, token, _wh, sql) => {
    ran.push({ token, sql });
    if (/^SELECT \* FROM .* LIMIT 0$/.test(sql) && token === 'app') throw new Error('INSUFFICIENT_PERMISSIONS');
    const m = /^CREATE TABLE (IF NOT EXISTS )?(\S+) AS SELECT/.exec(sql);
    if (m) {
      if (tables.has(m[2]) && !m[1]) throw new Error(`[TABLE_OR_VIEW_ALREADY_EXISTS] Cannot create table ${m[2]}. already exists`);
      tables.add(m[2]);
    }
    return {};
  };
  const access = createSourceAccess({ executeSql, sqlResultToObjects: () => [], dbFetch: async () => ({ ok: false }), appToken: async () => 'app', logger: { warn() {}, log() {}, error() {} } });
  const req = { dbHost: 'h', headers: { 'x-forwarded-access-token': 'person' } };
  const spec = { config: { result_table: 'main.out.results' }, data: {} };
  return { ran, tables, copy: () => access.copySamples(req, 'wh', spec, ['samples.bakehouse.sales']) };
}

test('REQ-123: a second build with the copy already in the target schema reuses it and still points the source at it', async () => {
  const w = warehouse();
  const first = await w.copy();
  assert.equal(w.tables.size, 1, 'the first build made one copy');
  const second = await w.copy();
  assert.equal(w.tables.size, 1, 'the second build made no second copy');
  assert.equal(second.data.tables['samples.bakehouse.sales'], first.data.tables['samples.bakehouse.sales']);
  assert.equal(second.data.tables['samples.bakehouse.sales'], 'main.out.bakehouse_sales');
});
