// T-587-UI-11 (REQ-587 G4, App side): the client call writes tables and domain onto draft.use_cases (the fields runPlanner maps by).
// Locked: do not weaken.
import test from 'node:test';
import assert from 'node:assert/strict';

const load = async () => {
  try { return await import('../../src/lib/assignUseCases.js'); } catch (err) { assert.fail(`app/frontend/src/lib/assignUseCases.js is missing: ${err.message}`); }
};
const DOMAINS = [{ name: 'Customer', tables: ['c.s.a'], subdomains: [{ name: 'Customer Profile', tables: ['c.s.a'] }] }];
const USE_CASES = [{ ref: 'u1', text: 'Predict churn' }, { ref: 'u2', text: 'Plan the party' }];

test('T-587-UI-11: the route is the assign route and the request carries refs, texts and the domains', async () => {
  const { ASSIGN_ROUTE, assignUseCases } = await load();
  assert.equal(ASSIGN_ROUTE, '/api/inspire/usecases/assign');
  let sent;
  const post = async (url, body) => { sent = { url, body }; return { use_cases: [] }; };
  await assignUseCases({ draft: { use_cases: USE_CASES, domains: DOMAINS }, post });
  assert.equal(sent.url, ASSIGN_ROUTE);
  assert.deepEqual(sent.body.use_cases, USE_CASES.map(({ ref, text }) => ({ ref, text })));
  assert.deepEqual(sent.body.domains.map((d) => d.name), ['Customer']);
  assert.deepEqual(sent.body.domains[0].subdomains, DOMAINS[0].subdomains);
});

test('T-587-UI-11: the answer is written as domain, tables and reason onto each draft use case; an unplaced one keeps domain null and no tables', async () => {
  const { assignUseCases } = await load();
  const post = async () => ({ use_cases: [
    { ref: 'u1', domain: 'Customer', tables: ['c.s.a'], reason: 'Uses profiles' },
    { ref: 'u2', domain: null, tables: [], reason: 'No supporting data' },
  ] });
  const next = await assignUseCases({ draft: { use_cases: USE_CASES, domains: DOMAINS }, post });
  assert.deepEqual(next, [
    { ref: 'u1', text: 'Predict churn', domain: 'Customer', tables: ['c.s.a'], reason: 'Uses profiles' },
    { ref: 'u2', text: 'Plan the party', domain: null, tables: [], reason: 'No supporting data' },
  ]);
});

test('T-587-UI-11: no use cases or no domains means no call, and a use case the answer skips stays unplaced', async () => {
  const { assignUseCases } = await load();
  let calls = 0;
  const post = async () => { calls += 1; return { use_cases: [] }; };
  assert.deepEqual(await assignUseCases({ draft: { use_cases: [], domains: DOMAINS }, post }), []);
  const kept = await assignUseCases({ draft: { use_cases: USE_CASES, domains: [] }, post });
  assert.equal(calls, 0);
  assert.ok(kept.every((u) => u.domain === null && u.tables.length === 0 && u.reason === 'No supporting data'));
  const skipped = await assignUseCases({ draft: { use_cases: USE_CASES, domains: DOMAINS }, post });
  assert.ok(skipped.every((u) => u.domain === null && u.reason === 'No supporting data'));
});
