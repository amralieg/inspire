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

// C67-START-SYNC-ROUTES: domains/propose answers inside the 3000 ms bar even when the model takes seconds: 202 with a launch id, then the same body on the follow route.
const S = require('./support/serverApp');
test.after(() => S.stopServer());
const PERSON = 'l@example.com';
const BODY = { business_name: 'Example Co', tables: [{ name: 'main.s.orders' }, { name: 'main.s.customers' }], add: ['Retail'] };
const REPLY = (b) => { const ids = String(JSON.stringify(b)).includes('customers') ? [1, 2] : [1]; return JSON.stringify({ domains: [{ name: 'Retail', closest: 'Retail', subdomains: [{ name: 'Order Lines', tables: ids }] }] }); };

test('C67-START-SYNC-ROUTES: a 5 s model still gets the propose request its answer in under 3000 ms (202 + launch id), and the follow route holds the unchanged proposal', async () => {
  S.reset({ managers: [PERSON] });
  S.state.modelReply = REPLY;
  S.state.modelDelayMs = 5000;
  const t0 = Date.now();
  const first = await S.request('POST', '/api/inspire/domains/propose', { person: PERSON, body: BODY });
  const took = Date.now() - t0;
  assert.ok(took < 3000, `propose answered in ${took} ms`);
  assert.equal(first.status, 202, first.text.slice(0, 300));
  assert.equal(first.data.state, 'starting');
  let got = first;
  for (let i = 0; i < 30 && got.status === 202; i++) got = await S.request('GET', `/api/run/launch/${first.data.launch_id}`, { person: PERSON });
  S.state.modelDelayMs = 0;
  assert.equal(got.status, 200, got.text.slice(0, 300));
  assert.equal(got.data.domains[0].name, 'Retail', 'the user-named domain stays verbatim');
  assert.deepEqual(got.data.domains[0].tables.slice().sort(), ['main.s.customers', 'main.s.orders']);
});

test('C67-START-SYNC-ROUTES: a quick model answers 200 at once, and a refused proposal keeps its status and error text', async () => {
  S.reset({ managers: [PERSON] });
  S.state.modelReply = REPLY;
  S.state.modelDelayMs = 0;
  const ok = await S.request('POST', '/api/inspire/domains/propose', { person: PERSON, body: BODY });
  assert.equal(ok.status, 200, ok.text.slice(0, 300));
  assert.equal(ok.data.domains[0].name, 'Retail');
  const bad = await S.request('POST', '/api/inspire/domains/propose', { person: PERSON, body: { business_name: 'Example Co', tables: [] } });
  assert.equal(bad.status, 400);
  assert.equal(bad.data.error, 'tables are required.');
});
