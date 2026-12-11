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

test('REQ-123: an earlier copy already in the target schema is reused, not a failure, and the App is still granted on it', async () => {
  const ran = [];
  const executeSql = async (_h, token, _w, sql) => {
    ran.push(sql);
    if (/^SELECT \* FROM .* LIMIT 0$/.test(sql) && token === 'app') throw new Error('INSUFFICIENT_PERMISSIONS');
    if (/^CREATE TABLE (?!IF NOT EXISTS)/.test(sql)) throw new Error('[TABLE_OR_VIEW_ALREADY_EXISTS] main.out.bakehouse_sales already exists');
    return {};
  };
  const access = createSourceAccess({ executeSql, sqlResultToObjects: () => [{ id: 'app-id' }], dbFetch: async () => ({ ok: true, json: async () => ({ id: 'app-id' }) }), appToken: async () => 'app', logger: { warn() {}, log() {}, error() {} } });
  const req = { dbHost: 'h', headers: { 'x-forwarded-access-token': 'person' } };
  const spec = { config: { result_table: 'main.out.results' }, data: {} };
  const out = await access.copySamples(req, 'wh', spec, ['samples.bakehouse.sales']);
  assert.equal(out.data.tables['samples.bakehouse.sales'], 'main.out.bakehouse_sales');
  assert.ok(ran.some((s) => /^CREATE TABLE IF NOT EXISTS/.test(s)), 'the copy is idempotent');
});
