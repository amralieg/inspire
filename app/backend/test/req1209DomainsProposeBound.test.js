const test = require('node:test');
const assert = require('node:assert/strict');
const { registerScopeDomainsRoute } = require('../lib/scopeDomains');
const LB = require('../lib/launchBoard');

const tables = ['c.s.a', 'c.s.b'].map((name) => ({ name }));
const reply = () => ({ endpoint: 'm', got: { ok: true, data: { choices: [{ message: { content: JSON.stringify({ domains: [{ name: 'Sales', subdomains: [{ name: 'Orders', tables: ['c.s.a', 'c.s.b'] }] }] }) } }] } } });
const out = () => { const r = { code: 200, body: null }; r.status = (c) => { r.code = c; return r; }; r.json = (b) => { r.body = b; return r; }; return r; };

test('REQ-1209: a slow domains/propose answers 202 starting inside the 3000 ms bar and its launch id returns the proposal', async () => {
  let handler = null;
  const app = { post: (_path, _auth, h) => { handler = h; } };
  registerScopeDomainsRoute(app, { requireToken: (_q, _s, n) => n(), chatModel: async () => { await new Promise((r) => setTimeout(r, 3300)); return reply(); } });
  const req = { headers: { 'x-forwarded-email': 'p@example.com', 'x-forwarded-preferred-username': 'p@example.com' }, body: { business_name: 'Example Co', tables }, query: {} };
  const res = out();
  const started = Date.now();
  await handler(req, res);
  assert.ok(Date.now() - started < 3000, `held ${Date.now() - started} ms`);
  assert.equal(res.code, 202);
  assert.equal(res.body.state, 'starting');
  const follow = out();
  await LB.follow({ params: { launchId: res.body.launch_id }, headers: req.headers }, follow);
  assert.equal(follow.code, 200);
  assert.deepEqual(follow.body.domains.flatMap((d) => d.tables).sort(), ['c.s.a', 'c.s.b']);
  LB.board.clear();
});
