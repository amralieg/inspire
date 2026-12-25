// REQ-1217 (C67-START-SYNC-ROUTES): the walk timed runplans/launch at 8.0 s and domains/propose at 3.2-3.3 s against the 3000 ms bar.
const test = require('node:test');
const assert = require('node:assert/strict');
const LB = require('../lib/launchBoard');
const { registerScopeDomainsRoute } = require('../lib/scopeDomains');

const PERSON = 'slowpropose@example.com';
const reply = { endpoint: 'm', got: { ok: true, data: { choices: [{ message: { content: JSON.stringify({ domains: [{ name: 'Sales', subdomains: [{ name: 'Order Flow', tables: [1, 2] }] }] }) } }] } } };
const fakeRes = () => { const r = { code: 200, body: null, status(c) { r.code = c; return r; }, json(d) { r.body = d; return r; }, set() { return r; }, setHeader() { return r; } }; return r; };

test('REQ-1217: with no override every start route answers inside the 3000 ms bar (the walk held runplans/launch 8.0 s)', () => {
  assert.ok(LB.answerMs({}) < 3000, `a start route holds the page ${LB.answerMs({})} ms`);
});

test('REQ-1217: a 3.3 s domains/propose answers 202 starting inside the bar, and its launch id returns the proposed domains', async () => {
  const saved = process.env.INSPIRE_LAUNCH_ANSWER_MS;
  delete process.env.INSPIRE_LAUNCH_ANSWER_MS;
  try {
    let route = null;
    const deps = { chatModel: async () => { await new Promise((r) => setTimeout(r, 3300)); return reply; } };
    registerScopeDomainsRoute({ post: (path, ...handlers) => { if (path === '/api/inspire/domains/propose') route = handlers[handlers.length - 1]; } }, deps, { requireToken: (q, s, n) => n() });
    assert.ok(route, 'the route is registered');
    const req = { headers: { 'x-forwarded-email': PERSON }, body: { business_name: 'Example Co', tables: [{ name: 'main.s.orders' }, { name: 'main.s.bills' }] }, query: {} };
    const res = fakeRes();
    const started = Date.now();
    await route(req, res);
    const held = Date.now() - started;
    assert.ok(held < 3000, `domains/propose held the page ${held} ms`);
    assert.equal(res.code, 202);
    assert.equal(res.body.state, 'starting');
    let done = null;
    for (let i = 0; i < 10 && !done; i += 1) {
      const got = fakeRes();
      await LB.follow({ headers: { 'x-forwarded-email': PERSON }, params: { launchId: res.body.launch_id } }, got);
      if (got.code !== 202) done = got;
    }
    assert.ok(done, 'the proposal finished');
    assert.equal(done.code, 200, JSON.stringify(done.body));
    assert.equal(done.body.domains[0].name, 'Sales');
    assert.deepEqual(done.body.domains[0].tables, ['main.s.orders', 'main.s.bills']);
  } finally { if (saved === undefined) delete process.env.INSPIRE_LAUNCH_ANSWER_MS; else process.env.INSPIRE_LAUNCH_ANSWER_MS = saved; }
});
