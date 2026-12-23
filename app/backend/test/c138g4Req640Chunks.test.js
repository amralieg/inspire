// REQ-640: a chunk that fails is retried, never silently skipped; every real table lands in a domain once.
const test = require('node:test');
const assert = require('node:assert/strict');
const { propose } = require('../lib/scopeDomains');

const reply = (content) => ({ endpoint: 'm', got: { ok: true, data: { choices: [{ message: { content } }] } } });
const many = Array.from({ length: 650 }, (_, i) => ({ name: `c.s.t${i}` }));
const ok = (ids) => JSON.stringify({ domains: [{ name: 'Sales', closest: 'Sales', subdomains: [{ name: 'Order Lines', tables: ids }] }] });
const idsOf = (msgs) => msgs[1].content.split('\n').slice(3).map((l) => l.split(' | ')[0]);

test('REQ-640 must-keep: a chunk whose first reply is garbage is retried and no table is skipped', async () => {
  let calls = 0; let garbled = false;
  const deps = { chatModel: async (_r, msgs) => {
    calls += 1;
    if (!garbled) { garbled = true; return reply('not json'); }
    return reply(ok(idsOf(msgs)));
  } };
  const { domains } = await propose(deps, { body: { business_name: 'Example Co', tables: many } });
  assert.equal(domains.flatMap((d) => d.tables).length, 650);
  assert.ok(calls > 3, 'more than one call per chunk: the failed one was retried');
});

test('REQ-640 must-fail: a chunk that always fails is reported, not silently dropped as success', async () => {
  const deps = { chatModel: async () => reply('not json') };
  let out; let err;
  try { out = await propose(deps, { body: { business_name: 'Example Co', tables: many } }); } catch (e) { err = e; }
  const placed = out ? out.domains.flatMap((d) => d.tables).length : 0;
  assert.ok(err || out.partial || placed === 650, 'either an error, a partial flag, or every table placed');
  if (!err && !out.partial) assert.equal(placed, 650);
});
