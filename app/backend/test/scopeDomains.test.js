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
