// C46 slow2: a statement that finishes 300 ms after submit must cost well under the old flat 2 s poll.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createExecuteSql } = require('../lib/sqlStatements');

test('a statement that finishes in 300 ms costs under 1 s', async () => {
  let t = 0;
  const done = () => ({ ok: true, json: async () => ({ statement_id: 's1', status: { state: t >= 300 ? 'SUCCEEDED' : 'RUNNING' }, manifest: { schema: { columns: [{ name: 'x' }] } }, result: { data_array: t >= 300 ? [['1']] : [] } }), text: async () => '' });
  const executeSql = createExecuteSql(async () => done(), { now: () => t, sleep: async (ms) => { t += ms; } });
  const result = await executeSql('h', 'tok', 'wh', 'SELECT 1');
  assert.equal(result.result.data_array.length, 1);
  assert.ok(t < 1000, `the statement cost ${t} ms`);
});
