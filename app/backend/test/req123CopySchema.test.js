// REQ-123: the sample copy creates its target schema first, and a refusal to create it is a plain sentence, not a raw SQL error.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createSourceAccess } = require('../lib/sourceAccess');

function harness({ failSchema = false } = {}) {
  const ran = [];
  const executeSql = async (_host, token, _wh, sql) => {
    ran.push({ token, sql });
    if (/^SELECT \* FROM .* LIMIT 0$/.test(sql) && token === 'app') throw new Error('INSUFFICIENT_PERMISSIONS');
    if (failSchema && /^CREATE SCHEMA/.test(sql)) throw new Error('[PERMISSION_DENIED] User does not have CREATE SCHEMA');
    return {};
  };
  const access = createSourceAccess({ executeSql, sqlResultToObjects: () => [], dbFetch: async () => ({ ok: false }), appToken: async () => 'app', logger: { warn() {}, log() {}, error() {} } });
  const req = { dbHost: 'h', headers: { 'x-forwarded-access-token': 'person' } };
  const spec = { config: { result_table: 'main.out.results' }, data: {} };
  return { ran, run: () => access.copySamples(req, 'wh', spec, ['samples.bakehouse.sales']) };
}

test('REQ-123: the target schema is created before the sample is copied', async () => {
  const h = harness();
  const out = await h.run();
  const sql = h.ran.filter((r) => r.token === 'person').map((r) => r.sql);
  const schema = sql.findIndex((s) => /^CREATE SCHEMA IF NOT EXISTS `main`\.`out`$/.test(s));
  const copy = sql.findIndex((s) => /^CREATE TABLE IF NOT EXISTS/.test(s));
  assert.ok(schema >= 0, `schema statement missing: ${sql.join(' | ')}`);
  assert.ok(copy > schema, 'the copy runs after the schema');
  assert.equal(out.data.tables['samples.bakehouse.sales'], 'main.out.bakehouse_sales');
});

test('REQ-123: a refused schema create is a plain sentence without the raw SQL error', async () => {
  const h = harness({ failSchema: true });
  await assert.rejects(h.run(), (err) => /main\.out/.test(err.message) && !/PERMISSION_DENIED|CREATE SCHEMA/.test(err.message));
});

// A catalog that remembers what exists: a plain CREATE fails "already exists" on an earlier copy and "schema not found" in a new target.
function statefulHarness() {
  const schemas = new Set();
  const tables = new Set();
  const executeSql = async (_host, token, _wh, sql) => {
    if (/^SELECT \* FROM .* LIMIT 0$/.test(sql) && token === 'app') throw new Error('INSUFFICIENT_PERMISSIONS');
    let m = sql.match(/^CREATE SCHEMA (IF NOT EXISTS )?(\S+)$/);
    if (m) {
      if (schemas.has(m[2]) && !m[1]) throw new Error(`[SCHEMA_ALREADY_EXISTS] ${m[2]}`);
      schemas.add(m[2]);
      return {};
    }
    m = sql.match(/^CREATE TABLE (IF NOT EXISTS )?(\S+) AS SELECT/);
    if (m) {
      if (!schemas.has(m[2].split('.').slice(0, 2).join('.'))) throw new Error(`[SCHEMA_NOT_FOUND] ${m[2]}`);
      if (tables.has(m[2]) && !m[1]) throw new Error(`[TABLE_OR_VIEW_ALREADY_EXISTS] ${m[2]} already exists`);
      tables.add(m[2]);
    }
    return {};
  };
  const access = createSourceAccess({ executeSql, sqlResultToObjects: () => [], dbFetch: async () => ({ ok: false }), appToken: async () => 'app', logger: { warn() {}, log() {}, error() {} } });
  const req = { dbHost: 'h', headers: { 'x-forwarded-access-token': 'person' } };
  const spec = { config: { result_table: 'main.fresh.results' }, data: {} };
  return { tables, run: () => access.copySamples(req, 'wh', spec, ['samples.bakehouse.sales']) };
}

test('REQ-123: a copy into a new target schema works, and a second copy with the earlier one in place reuses it', async () => {
  const h = statefulHarness();
  const first = await h.run();
  const second = await h.run();
  assert.equal(first.data.tables['samples.bakehouse.sales'], 'main.fresh.bakehouse_sales');
  assert.equal(second.data.tables['samples.bakehouse.sales'], 'main.fresh.bakehouse_sales');
  assert.equal(h.tables.size, 1, 'one copy, reused');
});
