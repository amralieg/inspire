// REQ-827: the statement submit itself tells the transport whether a 503 may be asked again: a read-only statement yes, a write no.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createExecuteSql } = require('../lib/sqlStatements');

const ok = { ok: true, status: 200, json: async () => ({ statement_id: 's1', status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: [] } }, result: { data_array: [] } }), text: async () => '' };

test('REQ-827 the SQL submit marks a read-only statement idempotent and a write not', async () => {
  const seen = [];
  const executeSql = createExecuteSql(async (host, token, path, options) => { seen.push([path, options.method, options.idempotent]); return ok; });
  await executeSql('https://h', 't', 'wh', 'SELECT 1');
  await executeSql('https://h', 't', 'wh', 'INSERT INTO main.s.t SELECT 1');
  assert.deepEqual(seen, [['/api/2.0/sql/statements', 'POST', true], ['/api/2.0/sql/statements', 'POST', false]]);
});
