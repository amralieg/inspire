const test = require('node:test');
const assert = require('node:assert/strict');
const { createSourceAccess } = require('../lib/sourceAccess');

function warehouse() {
  const tables = new Set();
  const schemas = new Set();
  const executeSql = async (_host, token, _wh, sql) => {
    if (/^SELECT \* FROM .* LIMIT 0$/.test(sql) && token === 'app') throw new Error('INSUFFICIENT_PERMISSIONS');
    let m = sql.match(/^CREATE SCHEMA (IF NOT EXISTS )?(.+)$/);
    if (m) {
      if (!m[1] && schemas.has(m[2])) throw new Error('SCHEMA_ALREADY_EXISTS');
      schemas.add(m[2]);
      return {};
    }
    m = sql.match(/^CREATE TABLE (IF NOT EXISTS )?(\S+) AS /);
    if (m) {
      const schema = m[2].split('.').slice(0, 2).join('.');
      if (!schemas.has(schema)) throw new Error('SCHEMA_NOT_FOUND');
      if (!m[1] && tables.has(m[2])) throw new Error('TABLE_OR_VIEW_ALREADY_EXISTS');
      tables.add(m[2]);
    }
    return {};
  };
  const access = createSourceAccess({ executeSql, sqlResultToObjects: () => [], dbFetch: async () => ({ ok: false }), appToken: async () => 'app', logger: { warn() {}, log() {}, error() {} } });
  const req = { dbHost: 'h', headers: { 'x-forwarded-access-token': 'person' } };
  const spec = { config: { result_table: 'main.out.results' }, data: {} };
  return { tables, run: () => access.copySamples(req, 'wh', spec, ['samples.bakehouse.sales']) };
}

test('REQ-123: copying again into a schema that already holds the copy reuses it instead of failing', async () => {
  const w = warehouse();
  const first = await w.run();
  const second = await w.run();
  assert.equal(second.data.tables['samples.bakehouse.sales'], 'main.out.bakehouse__sales');
  assert.deepEqual(second.data.tables, first.data.tables);
  assert.equal(w.tables.size, 1);
});

test('REQ-123: a target schema that does not exist yet is created, then the copy lands in it', async () => {
  const w = warehouse();
  const out = await w.run();
  assert.equal(out.data.tables['samples.bakehouse.sales'], 'main.out.bakehouse__sales');
  assert.equal(w.tables.size, 1);
});
