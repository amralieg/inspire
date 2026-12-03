'use strict';
// c32_stab2 (REQ-762 priority 2): wizard routes answer inside the 60 s Apps proxy budget.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

test('RC7W-W1a-01: labels/progress answers in under 2 s while the App token refresh takes 90 s', async () => {
  S.reset({ managers: ['l@example.com'] });
  S.state.oidcExpiresIn = 60; // inside the 2 min skew, so every request wants a refresh, yet the token is still valid
  const url = '/api/inspire/labels/progress?session_id=5001';
  const first = await S.request('GET', url, { person: 'l@example.com' });
  assert.equal(first.status, 200, first.text);
  S.state.holdFetch = (u) => u.pathname === '/oidc/v1/token'; // the token fetch now never answers
  const t0 = Date.now();
  const second = await S.request('GET', url, { person: 'l@example.com' });
  S.state.holdFetch = null;
  assert.equal(second.status, 200, second.text);
  assert.ok(Date.now() - t0 < 2000, `answered in ${Date.now() - t0} ms`);
});

test('RC7W-W1a-07: the launch read, write, app-access and model checks run side by side, not one after another', async () => {
  S.reset({ managers: ['l@example.com'], notebookPresent: true });
  S.state.fetchDelayMs = 300;
  const params = { '00_business_name': 'Acme', '01_uc_metadata': 'main', '02_inspire_database': S.APP_DB, '14_session_id': '7300', '15_operation': 'Discover Use Cases' };
  const t0 = Date.now();
  const r = await S.request('POST', '/api/run', { person: 'l@example.com', body: { params } });
  S.state.fetchDelayMs = 0;
  assert.equal(r.status, 200, r.text.slice(0, 300));
  // the checks end where the notebook publish starts: its first call is the first workspace/get-status
  const end = S.state.calls.findIndex((c) => c.path === '/api/2.0/workspace/get-status');
  const checks = S.state.calls.slice(0, end).filter((c) => c.category === 'action');
  const took = S.state.calls[end].at - t0;
  assert.ok(checks.length >= 6, `${checks.length} check calls`);
  assert.ok(took < checks.length * 300 * 0.7, `${checks.length} delayed check calls took ${took} ms; one after another would be ${checks.length * 300} ms`);
});

test('RC7W-W1a-06 follow-up: the baseline reads of one run go out in parallel (bounded at 8), not one per use case in turn', async () => {
  const VE = require('../lib/valueEstimate');
  const ids = Array.from({ length: 16 }, (_, i) => String(i + 1));
  const useCases = ids.map((id) => ({ id }));
  const specs = new Map(ids.map((id) => [id, { use_case_name: `uc${id}`, money: { rule: 'x' }, config: { result_table: `main.s.t${id}` } }]));
  let inFlight = 0;
  let peak = 0;
  const baselineOf = async () => { inFlight += 1; peak = Math.max(peak, inFlight); await new Promise((r) => setTimeout(r, 100)); inFlight -= 1; return 5; };
  const t0 = Date.now();
  const out = await VE.estimatesFor({ useCases, specs, measured: {}, baselineOf });
  const took = Date.now() - t0;
  assert.equal(Object.keys(out.use_cases).length, 16);
  assert.ok(took < 600, `16 reads of 100 ms took ${took} ms`);
  assert.ok(peak <= 8, `at most 8 in flight, saw ${peak}`);
});

// RC7W-W1b-02: a wizard route past the 60 s Apps proxy is answered 502/504, so each answers inside its time budget with what it has.
test('RC7W-W1b-02: domains/propose stops asking the model at the time budget and answers partial with the tables left', async () => {
  const { propose } = require('../lib/scopeDomains');
  const many = Array.from({ length: 700 }, (_, i) => ({ name: `c.s.t${i}`, comment: '' }));
  const deps = { chatModel: async (_req, msgs) => {
    await new Promise((r) => setTimeout(r, 100));
    const ids = msgs[1].content.split('\n').slice(3).map((l) => l.split(' | ')[0]);
    return { endpoint: 'm', got: { ok: true, data: { choices: [{ message: { content: JSON.stringify({ domains: [{ name: 'Sales', closest: 'Sales', subdomains: [{ name: 'Order Lines', tables: ids }] }] }) } }] } } };
  } };
  const out = await propose(deps, { body: { business_name: 'Example Co', tables: many, budget_ms: 150 } });
  assert.equal(out.partial, true);
  assert.equal(out.domains.flatMap((d) => d.tables).length, 600, 'the two chunks that fitted are placed');
  assert.equal(out.remaining.length, 100, 'the third chunk is handed back to ask again');
  assert.match(out.partial_note, /time budget/);
});

test('RC7W-W1b-02: domains/propose with one model call that never answers returns within the budget, partial, nothing placed', async () => {
  const { propose } = require('../lib/scopeDomains');
  const deps = { chatModel: () => new Promise(() => {}) };
  const t0 = Date.now();
  const out = await propose(deps, { body: { business_name: 'Example Co', tables: [{ name: 'c.s.a' }, { name: 'c.s.b' }], budget_ms: 200 } });
  assert.ok(Date.now() - t0 < 1500);
  assert.deepEqual([out.partial, out.domains.length, out.remaining.length], [true, 0, 2]);
});

test('RC7W-W1b-02: /api/relationships over many tables answers within the budget with partial=true when the statements are slow', async () => {
  const { makeApp, listen } = require('./support/implementApp');
  const made = makeApp({ sqlLatencyMs: 3000, statements: { 'information_schema.columns': () => ({ rows: [] }), "constraint_type = 'PRIMARY KEY'": () => ({ rows: [] }), "constraint_type = 'FOREIGN KEY'": () => ({ rows: [] }) } });
  const srv = await listen(made.app);
  try {
    const t0 = Date.now();
    const r = await fetch(`${srv.url}/api/relationships?warehouse_id=wh1`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'owner@example.com' },
      body: JSON.stringify({ tables: ['main.s.orders', 'main.s.customers'], budget_ms: 300 }) });
    const body = await r.json();
    assert.equal(r.status, 200, JSON.stringify(body));
    assert.ok(Date.now() - t0 < 1500, `answered in ${Date.now() - t0} ms`);
    assert.equal(body.partial, true);
    assert.deepEqual(body.unreadable, [], 'a table whose read is late is pending, not unreadable');
    assert.deepEqual(body.pending, ['main.s.orders', 'main.s.customers']);
  } finally { srv.close?.(); }
});
