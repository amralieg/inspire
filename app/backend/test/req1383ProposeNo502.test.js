// REQ-1383 (High): POST /api/inspire/domains/propose answered 502 on the live Discover walk (W07_domains).
// Causes: an empty or unparsable model reply, and a reply that corrects itself (several JSON objects with prose between).
// Must-fail: nothing or a refusal still ends in a clean 502 "The model did not answer". Must-keep: one flaky reply or a self-correcting reply answers.
const test = require('node:test');
const assert = require('node:assert/strict');
const { propose } = require('../lib/scopeDomains');

const body = { business_name: 'Example Co', tables: [{ name: 'main.s.orders' }, { name: 'main.s.bills' }] };
const wrap = (content) => ({ endpoint: 'm', got: { ok: true, data: { choices: [{ message: { content } }] } } });
const obj = (name) => JSON.stringify({ domains: [{ name, subdomains: [{ name: 'Order Flow', tables: [1, 2] }] }] });
const run = (replies) => { let calls = 0; return { calls: () => calls, run: () => propose({ chatModel: async () => replies[Math.min(calls++, replies.length - 1)] }, { body }) }; };

test('REQ-1383: an empty, unparsable or reasonless first reply is retried once and the route answers', async () => {
  for (const first of [null, { reason: 'x' }, wrap('not json')]) {
    const t = run([first, wrap(obj('Sales'))]);
    const { domains } = await t.run();
    assert.equal(t.calls(), 2);
    assert.equal(domains[0].name, 'Sales');
  }
});

test('REQ-1383: a self-correcting reply with prose between objects answers with the last object', async () => {
  const t = run([wrap(`${obj('Draft')}\n\nWait { not valid } corrected:\n\n${obj('Sales')}`)]);
  const { domains } = await t.run();
  assert.equal(t.calls(), 1);
  assert.equal(domains[0].name, 'Sales');
});

test('REQ-1383: a model that never answers or refuses ends in one clean 502, a refusal is never retried', async () => {
  const empty = run([null]);
  await assert.rejects(empty.run(), (e) => e.status === 502 && e.message === 'The model did not answer. Try again.');
  assert.equal(empty.calls(), 2);
  const refused = run([{ endpoint: 'm', got: { ok: false, status: 403, data: {} } }]);
  await assert.rejects(refused.run(), (e) => e.status === 502);
  assert.equal(refused.calls(), 1);
});
