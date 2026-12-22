// REQ-587 W6: the domain proposal route repairs names with the shared validator, drops invented tables and places every real table once.
const test = require('node:test');
const assert = require('node:assert/strict');
const { propose } = require('../lib/scopeDomains');

const reply = (domains) => ({ endpoint: 'm', got: { ok: true, data: { choices: [{ message: { content: JSON.stringify({ domains }) } }] } } });
const tables = ['c.s.a', 'c.s.b', 'c.s.c', 'c.s.d'].map((name) => ({ name }));

test('names are repaired by the shared rules, invented tables dropped, left-over tables placed', async () => {
  const deps = { chatModel: async () => reply([
    { name: 'Customers', subdomains: [{ name: 'Profile', tables: ['c.s.a', 'c.s.zzz'] }, { name: 'Service Desk Cases', tables: ['c.s.b'] }] },
    { name: 'Supply Chain', subdomains: [{ name: 'Stock Levels', tables: ['c.s.c'] }] },
  ]) };
  const { domains } = await propose(deps, { body: { business_name: 'Example Co', tables } });
  assert.deepEqual(domains.map((d) => d.name), ['Customer', 'Supply']);
  assert.deepEqual(domains[0].subdomains.map((s) => s.name), ['Customer Profile', 'Service Desk']);
  assert.equal(domains.flatMap((d) => d.tables).sort().join(), 'c.s.a,c.s.b,c.s.c,c.s.d', 'every real table once, none invented');
});

test('a manual domain that breaks the rules is refused before the model is asked', async () => {
  let asked = 0;
  const deps = { chatModel: async () => { asked += 1; return reply([]); } };
  await assert.rejects(propose(deps, { body: { tables, add: ['Customers'] } }), (err) => err.status === 400);
  assert.equal(asked, 0);
});

// RC6-SET-01: a big selection (long three-part names) must not be cut off by the model's token limit, which made the whole answer unparsable (502).
test('300 long table names in one prompt still get an answer that fits the model token limit', async () => {
  const many = Array.from({ length: 600 }, (_, i) => ({ name: `some_long_catalog_name.some_long_schema_name_${i % 7}.some_long_table_name_number_${i}`, comment: '' }));
  const deps = { chatModel: async (_req, msgs, maxTokens) => {
    const lines = msgs[1].content.split('\n').slice(3);
    const ids = lines.map((l) => l.split(' | ')[0]);
    let content = JSON.stringify({ domains: [{ name: 'Sales', closest: 'Sales', subdomains: [{ name: 'Order Lines', tables: ids }] }] });
    if (content.length / 3 > maxTokens) content = content.slice(0, Math.floor(maxTokens * 3));
    return { endpoint: 'm', got: { ok: true, data: { choices: [{ message: { content } }] } } };
  } };
  const { domains } = await propose(deps, { body: { business_name: 'Example Co', tables: many } });
  assert.equal(domains.flatMap((d) => d.tables).length, 600);
});

// REQ-604: an unparsable model reply is logged (first 200 chars, one line) so intermittent 502s can be diagnosed; the 502 itself is unchanged.
test('an unparsable model reply is logged once, cut at 200 characters, and the 502 is unchanged', async () => {
  const lines = [];
  const orig = console.warn;
  console.warn = (...a) => lines.push(a.join(' '));
  const run = (content) => propose({ chatModel: async () => ({ endpoint: 'm', got: { ok: true, data: { choices: [{ message: { content } }] } } }) }, { body: { business_name: 'Example Co', tables } });
  try {
    await assert.rejects(run('Sorry,\nI cannot\ndo that.'), (err) => err.status === 502 && err.message === 'The model did not return domains. Try again.');
    await assert.rejects(run('x'.repeat(500)), (err) => err.status === 502);
  } finally { console.warn = orig; }
  assert.equal(lines.length, 2);
  assert.equal(lines[0], '[scopeDomains] unparsable model reply: Sorry, I cannot do that.');
  assert.equal(lines[1], `[scopeDomains] unparsable model reply: ${'x'.repeat(200)}`);
});

// BUG-C52-PROPOSE-502: one flaky model reply no longer reaches the user as a 502.
const goodReply = { endpoint: 'm', got: { ok: true, data: { choices: [{ message: { content: JSON.stringify({ domains: [{ name: 'Sales', subdomains: [{ name: 'Order Flow', tables: [1] }] }] }) } }] } } };
const proposeWith = (replies) => { let calls = 0; return { calls: () => calls, run: () => propose({ chatModel: async () => replies[Math.min(calls++, replies.length - 1)] }, { body: { business_name: 'Example Co', tables: [{ name: 'main.s.orders', comment: 'orders' }] } }) }; };

test('BUG-C52-PROPOSE-502: domains/propose retries once when the model returns nothing, then answers', async () => {
  for (const first of [null, { reason: 'x' }, { endpoint: 'm', got: { ok: true, data: { choices: [{ message: { content: 'not json' } }] } } }]) {
    const t = proposeWith([first, goodReply]);
    const { domains } = await t.run();
    assert.equal(t.calls(), 2);
    assert.equal(domains[0].name, 'Sales');
  }
});

test('BUG-C52-PROPOSE-502: domains/propose still fails cleanly after the one retry, and never retries a refusal', async () => {
  const empty = proposeWith([null]);
  await assert.rejects(empty.run(), (err) => err.status === 502 && err.message === 'The model did not answer. Try again.');
  assert.equal(empty.calls(), 2);
  const refused = proposeWith([{ endpoint: 'm', got: { ok: false, status: 403, data: {} } }]);
  await assert.rejects(refused.run(), (err) => err.status === 502 && err.message === 'The model did not answer. Try again.');
  assert.equal(refused.calls(), 1);
});

test('BUG-C91-PROPOSE-502: a reply that corrects itself (several JSON objects with prose between) answers with the last object, not a 502', async () => {
  const obj = (name, tables) => JSON.stringify({ domains: [{ name, closest: 'Customer', subdomains: [{ name: 'Order Flow', tables }] }] });
  const content = `${obj('Sales', [1])}\n\nWait, a { brace in prose } and an empty list is not allowed; corrected:\n\n${obj('Sales', [1])}\n\nFinal answer:\n${JSON.stringify({ domains: [{ name: 'Sales', subdomains: [{ name: 'Order Flow', tables: [1] }, { name: 'Billing Run', tables: [2] }] }] })}`;
  const t = { calls: 0 };
  const { domains } = await propose({ chatModel: async () => { t.calls += 1; return { endpoint: 'm', got: { ok: true, data: { choices: [{ message: { content } }] } } }; } },
    { body: { business_name: 'Example Co', tables: [{ name: 'main.s.orders' }, { name: 'main.s.bills' }] } });
  assert.equal(t.calls, 1, 'no retry needed');
  assert.deepEqual(domains[0].subdomains.map((s) => s.name), ['Order Flow', 'Billing Run'], 'the last object wins');
});

test('REQ-604: a model failure on a later chunk keeps the domains of the earlier chunks and names the tables left', async () => {
  const many = Array.from({ length: 450 }, (_, i) => ({ name: `c.s.t${i}`, comment: '' }));
  let calls = 0;
  const deps = { chatModel: async (_req, msgs) => {
    calls += 1;
    if (calls > 1) return { endpoint: 'm', got: { ok: false, status: 500, data: {} } };
    const ids = msgs[1].content.split('\n').slice(3).map((l) => l.split(' | ')[0]);
    return { endpoint: 'm', got: { ok: true, data: { choices: [{ message: { content: JSON.stringify({ domains: [{ name: 'Sales', subdomains: [{ name: 'Order Lines', tables: ids }] }] }) } }] } } };
  } };
  const out = await propose(deps, { body: { business_name: 'Example Co', tables: many } });
  assert.equal(out.partial, true);
  assert.equal(out.domains.flatMap((d) => d.tables || d.subdomains.flatMap((s) => s.tables)).length, 300);
  assert.equal(out.remaining.length, 150);
});
