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
  return { ran, access, req, run: () => access.copySamples(req, 'wh', spec, ['samples.bakehouse.sales']) };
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

test('D-COPYNAME: two samples that would get the same copy name are refused with a plain sentence before anything is copied', async () => {
  const h = harness();
  const spec = { config: { result_table: 'main.out.results' }, data: {} };
  await assert.rejects(h.access.copySamples(h.req, 'wh', spec, ['samples.a_b.c', 'samples.a.b_c']), (err) => /samples\.a_b\.c and samples\.a\.b_c would both be copied as main\.out\.a_b_c/.test(err.message));
  assert.equal(h.ran.filter((r) => /^CREATE TABLE/.test(r.sql)).length, 0);
});
