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

test('BUG-C91-PROPOSE-502: a reply that corrects itself (several JSON objects with prose between) answers with the last object, not a 502', async () => {
  const obj = (name, tables) => JSON.stringify({ domains: [{ name, closest: 'Customer', subdomains: [{ name: 'Order Flow', tables }] }] });
  const content = `${obj('Sales', [1])}\n\nWait, a { brace in prose } and an empty list is not allowed; corrected:\n\n${obj('Sales', [1])}\n\nFinal answer:\n${JSON.stringify({ domains: [{ name: 'Sales', subdomains: [{ name: 'Order Flow', tables: [1] }, { name: 'Billing Run', tables: [2] }] }] })}`;
  const t = { calls: 0 };
  const { domains } = await propose({ chatModel: async () => { t.calls += 1; return { endpoint: 'm', got: { ok: true, data: { choices: [{ message: { content } }] } } }; } },
    { body: { business_name: 'Example Co', tables: [{ name: 'main.s.orders' }, { name: 'main.s.bills' }] } });
  assert.equal(t.calls, 1, 'no retry needed');
  assert.deepEqual(domains[0].subdomains.map((s) => s.name), ['Order Flow', 'Billing Run'], 'the last object wins');
});
