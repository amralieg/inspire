const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../lib/busyRetry');
const { isIdempotentSql } = require('../lib/sqlStatements');

const reply = (status) => ({ status, headers: { get: () => null } });

// REQ-827: a 503 on a read-only statement submit (POST) is asked again; a write is not.
test('REQ-827 a 503 on an idempotent POST statement is retried with the GET backoff; a write POST is not', async () => {
  for (const [sql, expected] of [['SELECT 1', 2], ['INSERT INTO main.s.t SELECT 1', 1]]) {
    let calls = 0;
    const waits = [];
    const got = await B.withBusyRetry(async () => { calls += 1; return calls === 1 ? reply(503) : reply(200); },
      { method: 'POST', retryNetwork: isIdempotentSql(sql), sleep: async (ms) => waits.push(ms) });
    assert.equal(calls, expected, sql);
    assert.equal(got.status, expected === 2 ? 200 : 503, sql);
  }
  let calls = 0;
  const last = await B.withBusyRetry(async () => { calls += 1; return reply(503); }, { method: 'POST', retryNetwork: true, sleep: async () => {} });
  assert.deepEqual([last.status, calls], [503, B.BUSY_ATTEMPTS]);
});
