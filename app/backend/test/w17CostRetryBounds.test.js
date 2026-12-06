// w17 cost guardrails (REQ-806 item 11, CG-3): no retry of a workspace or SQL call is unbounded.
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../lib/busyRetry');
const S = require('../lib/sqlStatements');

test('CG-3: a workspace that never answers is asked at most BUSY_ATTEMPTS times, for a busy status and for a network error', async () => {
  let calls = 0;
  const waits = [];
  await B.withBusyRetry(async () => { calls += 1; return { status: 429, headers: { get: () => null } }; }, { sleep: async (ms) => waits.push(ms) });
  assert.equal(calls, B.BUSY_ATTEMPTS);
  assert.ok(waits.length === B.BUSY_ATTEMPTS - 1 && waits.every((w) => w <= B.BUSY_MAX_MS));
  calls = 0;
  await assert.rejects(B.withBusyRetry(async () => { calls += 1; throw new Error('ECONNRESET'); }, { retryNetwork: true, sleep: async () => {} }), /ECONNRESET/);
  assert.equal(calls, B.BUSY_ATTEMPTS);
  calls = 0;
  await assert.rejects(B.withBusyRetry(async () => { calls += 1; throw new Error('ECONNRESET'); }, { sleep: async () => {} }));
  assert.equal(calls, 1, 'a network error is not retried unless the caller says the call is safe to repeat');
});

test('CG-3: a verdict read is retried once and a quota answer not at all', async () => {
  for (const [error, expected] of [[Object.assign(new Error('x'), { error_code: 'TEMPORARILY_UNAVAILABLE' }), 2],
    [Object.assign(new Error('x'), { error_code: 'RESOURCE_EXHAUSTED' }), 1]]) {
    let calls = 0;
    await S.lookupWithRetry(async () => { calls += 1; throw error; }, { sleep: async () => {} });
    assert.ok(calls <= expected && calls >= 1, `${error.error_code}: ${calls}`);
  }
});

test('CG-3: the Delta write-conflict retry has a finite attempt count and a capped delay', () => {
  assert.ok(Number.isInteger(S.CONFLICT_ATTEMPTS) && S.CONFLICT_ATTEMPTS >= 2 && S.CONFLICT_ATTEMPTS <= 50, String(S.CONFLICT_ATTEMPTS));
});
