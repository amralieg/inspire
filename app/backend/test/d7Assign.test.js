// T-587-UI-11 (REQ-587 G4, App side): POST /api/inspire/usecases/assign maps use cases to domains and tables. Locked: do not weaken.
// An off-topic use case stays unplaced ("No supporting data"), only known tables come back, a hallucinated table is dropped.
const test = require('node:test');
const assert = require('node:assert/strict');

const load = () => { try { return require('../lib/scopeAssign'); } catch (err) { assert.fail(`app/backend/lib/scopeAssign.js is missing: ${err.message}`); } };
const reply = (assignments) => ({ endpoint: 'm', got: { ok: true, data: { choices: [{ message: { content: JSON.stringify({ use_cases: assignments }) } }] } } });
const domains = [
  { name: 'Customer', tables: ['c.s.a', 'c.s.b'], subdomains: [{ name: 'Customer Profile', tables: ['c.s.a', 'c.s.b'] }] },
  { name: 'Order', tables: ['c.s.c'], subdomains: [{ name: 'Order Capture', tables: ['c.s.c'] }] },
];
const use_cases = [{ ref: 'u1', text: 'Predict customer churn' }, { ref: 'u2', text: 'Forecast order volume' }, { ref: 'u3', text: 'Plan the office party' }];
const call = (assign, chat, extra = {}) => assign.assign({ chatModel: chat }, { body: { use_cases, domains, ...extra } });

test('T-587-UI-11: placed use cases carry domain, tables and reason; an off-topic one stays unplaced with "No supporting data"', async () => {
  const assign = load();
  const out = await call(assign, async () => reply([
    { ref: 'u1', domain: 'Customer', tables: ['c.s.a'], reason: 'Uses customer profile data' },
    { ref: 'u2', domain: 'Order', tables: ['c.s.c'], reason: 'Uses order data' },
    { ref: 'u3', domain: 'Customer', tables: [], reason: 'Not about data' },
  ]));
  assert.deepEqual(out.use_cases.map((u) => u.ref), ['u1', 'u2', 'u3']);
  assert.equal(out.use_cases[0].domain, 'Customer');
  assert.deepEqual(out.use_cases[0].tables, ['c.s.a']);
  assert.equal(out.use_cases[2].domain, null, 'an off-topic use case is never forced into a domain');
  assert.deepEqual(out.use_cases[2].tables, []);
  assert.equal(out.use_cases[2].reason, 'No supporting data');
});

test('T-587-UI-11: a hallucinated table is dropped; a use case left with no real table is unplaced', async () => {
  const assign = load();
  const out = await call(assign, async () => reply([
    { ref: 'u1', domain: 'Customer', tables: ['c.s.a', 'c.s.zzz'], reason: 'x' },
    { ref: 'u2', domain: 'Order', tables: ['c.s.invented'], reason: 'x' },
  ]));
  assert.deepEqual(out.use_cases[0].tables, ['c.s.a']);
  assert.equal(out.use_cases[1].domain, null);
  assert.equal(out.use_cases[1].reason, 'No supporting data');
});

test('T-587-UI-11: an unknown domain name or a use case the model skipped is unplaced, and every input ref is answered once', async () => {
  const assign = load();
  const out = await call(assign, async () => reply([
    { ref: 'u1', domain: 'Nowhere', tables: ['c.s.a'], reason: 'x' },
    { ref: 'u9', domain: 'Order', tables: ['c.s.c'], reason: 'x' },
  ]));
  assert.deepEqual(out.use_cases.map((u) => u.ref), ['u1', 'u2', 'u3']);
  assert.ok(out.use_cases.every((u) => u.domain === null && u.reason === 'No supporting data'));
});

test('T-587-UI-11: bad input is refused with 400 before the model is asked', async () => {
  const assign = load();
  let asked = 0;
  const chat = async () => { asked += 1; return reply([]); };
  await assert.rejects(assign.assign({ chatModel: chat }, { body: { use_cases: [], domains } }), (e) => e.status === 400);
  await assert.rejects(assign.assign({ chatModel: chat }, { body: { use_cases, domains: [] } }), (e) => e.status === 400);
  assert.equal(asked, 0);
});

test('T-587-UI-11: the route is registered and the model call is the one scopeDomains shares', async () => {
  const assign = load();
  const routes = [];
  assign.registerScopeAssignRoute({ post: (path) => routes.push(path) }, { requireToken: () => {} });
  assert.deepEqual(routes, ['/api/inspire/usecases/assign']);
  const domainsLib = require('../lib/scopeDomains');
  assert.equal(typeof domainsLib.askJson, 'function', 'scopeDomains exports the shared askJson');
});
