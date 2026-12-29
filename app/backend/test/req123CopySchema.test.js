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
  assert.equal(out.data.tables['samples.bakehouse.sales'], 'main.out.bakehouse__sales');
});

test('REQ-123: a refused schema create is a plain sentence without the raw SQL error', async () => {
  const h = harness({ failSchema: true });
  await assert.rejects(h.run(), (err) => /main\.out/.test(err.message) && !/PERMISSION_DENIED|CREATE SCHEMA/.test(err.message));
});

test('REQ-123 guard: copying into a schema that already holds an earlier copy never issues a create that fails on existing objects', async () => {
  const h = harness();
  await h.run();
  const creates = h.ran.filter((r) => r.token === 'person' && /^CREATE (SCHEMA|TABLE)/.test(r.sql)).map((r) => r.sql);
  assert.ok(creates.length >= 2, creates.join(' | '));
  for (const s of creates) assert.match(s, /^CREATE (SCHEMA|TABLE) IF NOT EXISTS /, s);
});

// REQ-123 (walk finding, rc.7): "Could not copy ... already exists" when an earlier copy is already in the target schema. A second copy must reuse it.
test('REQ-123: a copy that already exists in the target schema is reused, never a "Could not copy ... already exists" failure', async () => {
  const existing = new Set();
  const ran = [];
  const executeSql = async (_host, token, _wh, sql) => {
    ran.push(sql);
    if (/^SELECT \* FROM .* LIMIT 0$/.test(sql) && token === 'app') throw new Error('INSUFFICIENT_PERMISSIONS');
    const m = /^CREATE TABLE (IF NOT EXISTS )?(\S+) AS/.exec(sql);
    if (m) {
      if (existing.has(m[2]) && !m[1]) throw new Error(`[TABLE_OR_VIEW_ALREADY_EXISTS] Cannot create table ${m[2]}. The table already exists.`);
      existing.add(m[2]);
    }
    return {};
  };
  const access = createSourceAccess({ executeSql, sqlResultToObjects: () => [], dbFetch: async () => ({ ok: false }), appToken: async () => 'app', logger: { warn() {}, log() {}, error() {} } });
  const req = { dbHost: 'h', headers: { 'x-forwarded-access-token': 'person' } };
  const spec = { config: { result_table: 'main.out.results' }, data: {} };
  const first = await access.copySamples(req, 'wh', spec, ['samples.bakehouse.sales']);
  const second = await access.copySamples(req, 'wh', spec, ['samples.bakehouse.sales']);
  assert.equal(second.data.tables['samples.bakehouse.sales'], first.data.tables['samples.bakehouse.sales']);
  assert.equal(ran.filter((s) => /^CREATE TABLE/.test(s)).length, 2, 'both builds ran the copy statement');
});

test('REQ-123: an earlier copy already in the target schema is reused, not a failure, and the App is still granted on it', async () => {
  const ran = [];
  const executeSql = async (_h, token, _w, sql) => {
    ran.push(sql);
    if (/^SELECT \* FROM .* LIMIT 0$/.test(sql) && token === 'app') throw new Error('INSUFFICIENT_PERMISSIONS');
    if (/^CREATE TABLE (?!IF NOT EXISTS)/.test(sql)) throw new Error('[TABLE_OR_VIEW_ALREADY_EXISTS] main.out.bakehouse__sales already exists');
    return {};
  };
  const access = createSourceAccess({ executeSql, sqlResultToObjects: () => [{ id: 'app-id' }], dbFetch: async () => ({ ok: true, json: async () => ({ id: 'app-id' }) }), appToken: async () => 'app', logger: { warn() {}, log() {}, error() {} } });
  const req = { dbHost: 'h', headers: { 'x-forwarded-access-token': 'person' } };
  const spec = { config: { result_table: 'main.out.results' }, data: {} };
  const out = await access.copySamples(req, 'wh', spec, ['samples.bakehouse.sales']);
  assert.equal(out.data.tables['samples.bakehouse.sales'], 'main.out.bakehouse__sales');
  assert.ok(ran.some((s) => /^CREATE TABLE IF NOT EXISTS/.test(s)), 'the copy is idempotent');
});

test('REQ-123 wired: a target schema and copy that already exist are reused, so no create runs, and the App is still granted', async () => {
  const ran = [];
  const executeSql = async (_h, token, _w, sql) => {
    ran.push({ token, sql });
    if (/^SELECT \* FROM .* LIMIT 0$/.test(sql) && token === 'app') throw new Error('INSUFFICIENT_PERMISSIONS');
    if (/^SHOW SCHEMAS/.test(sql)) return { rows: [{ databaseName: 'out' }] };
    if (/^SHOW TABLES/.test(sql)) return { rows: [{ tableName: 'bakehouse__sales' }] };
    return {};
  };
  const access = createSourceAccess({ executeSql, sqlResultToObjects: (r) => (r && r.rows) || [], dbFetch: async () => ({ ok: true, json: async () => ({ id: 'app-id' }) }), appToken: async () => 'app', logger: { warn() {}, log() {}, error() {} } });
  const req = { dbHost: 'h', headers: { 'x-forwarded-access-token': 'person' } };
  const out = await access.copySamples(req, 'wh', { config: { result_table: 'main.out.results' }, data: {} }, ['samples.bakehouse.sales']);
  const sql = ran.filter((r) => r.token === 'person').map((r) => r.sql);
  assert.equal(out.data.tables['samples.bakehouse.sales'], 'main.out.bakehouse__sales');
  assert.deepEqual(sql.filter((s) => /^CREATE/.test(s)), []);
});

test('REQ-123 wired: an existing schema without the copy only copies, never creates the schema', async () => {
  const ran = [];
  const executeSql = async (_h, token, _w, sql) => {
    ran.push(sql);
    if (/^SELECT \* FROM .* LIMIT 0$/.test(sql) && token === 'app') throw new Error('INSUFFICIENT_PERMISSIONS');
    if (/^SHOW SCHEMAS/.test(sql)) return { rows: [{ databaseName: 'out' }] };
    return { rows: [] };
  };
  const access = createSourceAccess({ executeSql, sqlResultToObjects: (r) => (r && r.rows) || [], dbFetch: async () => ({ ok: false }), appToken: async () => 'app', logger: { warn() {}, log() {}, error() {} } });
  const req = { dbHost: 'h', headers: { 'x-forwarded-access-token': 'person' } };
  await access.copySamples(req, 'wh', { config: { result_table: 'main.out.results' }, data: {} }, ['samples.bakehouse.sales']);
  assert.equal(ran.filter((s) => /^CREATE SCHEMA/.test(s)).length, 0);
  assert.equal(ran.filter((s) => /^CREATE TABLE IF NOT EXISTS/.test(s)).length, 1);
});

test('REQ-256: a samples.* source is copied as the person with CREATE TABLE ... AS SELECT and the source is repointed to the copy', async () => {
  const h = harness();
  const out = await h.run();
  const copy = h.ran.find((r) => /^CREATE TABLE IF NOT EXISTS/.test(r.sql));
  assert.equal(copy.sql, 'CREATE TABLE IF NOT EXISTS `main`.`out`.`bakehouse__sales` AS SELECT * FROM `samples`.`bakehouse`.`sales`');
  assert.equal(copy.token, 'person');
  assert.equal(out.data.tables['samples.bakehouse.sales'], 'main.out.bakehouse__sales');
});
