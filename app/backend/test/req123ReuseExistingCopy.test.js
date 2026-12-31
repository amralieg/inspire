// REQ-123: a second Copy into for the same sample reuses the copy already in the target schema instead of failing "already exists".
const test = require('node:test');
const assert = require('node:assert/strict');
const { createSourceAccess } = require('../lib/sourceAccess');

// A warehouse stand-in with Unity Catalog's rule: CREATE TABLE without IF NOT EXISTS on an existing table fails.
function warehouse() {
  const tables = new Set();
  const executeSql = async (_h, token, _w, sql) => {
    if (/^SELECT \* FROM .* LIMIT 0$/.test(sql) && token === 'app') throw new Error('INSUFFICIENT_PERMISSIONS');
    const m = /^CREATE TABLE (IF NOT EXISTS )?(\S+) AS/.exec(sql);
    if (m) {
      if (tables.has(m[2]) && !m[1]) throw new Error(`Could not copy: ${m[2]} already exists`);
      tables.add(m[2]);
    }
    return {};
  };
  return executeSql;
}

const req = { dbHost: 'h', headers: { 'x-forwarded-access-token': 'person' } };
const spec = { config: { result_table: 'main.out.results' }, data: {} };

test('REQ-123: copying the same sample twice reuses the existing copy (must-keep, real code)', async () => {
  const access = createSourceAccess({ executeSql: warehouse(), sqlResultToObjects: () => [], dbFetch: async () => ({ ok: false }), appToken: async () => 'app', logger: { warn() {}, log() {}, error() {} } });
  const first = await access.copySamples(req, 'wh', spec, ['samples.bakehouse.sales']);
  const second = await access.copySamples(req, 'wh', spec, ['samples.bakehouse.sales']);
  assert.deepEqual(second.data.tables, first.data.tables);
});

test('REQ-123: the same warehouse refuses a copier that omits IF NOT EXISTS (planted must-fail)', async () => {
  const run = warehouse();
  const plantedCopy = () => run('h', 'person', 'wh', 'CREATE TABLE `main`.`out`.`bakehouse_sales` AS SELECT * FROM samples.bakehouse.sales');
  await plantedCopy();
  await assert.rejects(plantedCopy(), /already exists/);
});
