const test = require('node:test');
const assert = require('node:assert/strict');
const LB = require('../lib/launchBoard');
const RCJ = require('../lib/runCheckJobs');
const { registerScopeDomainsRoute } = require('../lib/scopeDomains');

const BAR_MS = 3000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

test('REQ-1217: the default answer bounds of start routes and the run check sit under the 3000 ms bar', () => {
  assert.ok(LB.answerMs({}) < BAR_MS, `launch bound ${LB.answerMs({})} ms`);
  assert.ok(RCJ.answerMsOf({}) < BAR_MS, `run check bound ${RCJ.answerMsOf({})} ms`);
});

test('REQ-1217: domains/propose answers 202 starting inside the bound while the model is slow', async () => {
  process.env.INSPIRE_LAUNCH_ANSWER_MS = '100';
  try {
    let handler;
    const app = { post: (path, _auth, fn) => { if (path === '/api/inspire/domains/propose') handler = fn; } };
    const reply = JSON.stringify({ domains: [{ name: 'Sales', subdomains: [{ name: 'Order Flow', tables: [1] }] }] });
    const chatModel = async () => { await sleep(500); return { endpoint: 'e', got: { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: reply } }] }), text: async () => reply } }; };
    registerScopeDomainsRoute(app, { requireToken: (q, r, n) => n(), chatModel });
    const res = { code: 200, body: null, status(c) { res.code = c; return res; }, json(b) { res.body = b; return res; } };
    const t = Date.now();
    await handler({ headers: { 'x-forwarded-email': 'a@example.com' }, body: { business_name: 'Shop', tables: [{ name: 'main.s.orders' }] }, query: {} }, res);
    assert.ok(Date.now() - t < 400, `held ${Date.now() - t} ms`);
    assert.equal(res.code, 202);
    assert.equal(res.body.state, 'starting');
  } finally { delete process.env.INSPIRE_LAUNCH_ANSWER_MS; LB.board.clear(); }
});
