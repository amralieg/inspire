// REQ-0912 (D-C71-1 allowed, fix 598595de7): a model reply that is not usable never gives a 502; the use case's own pick answers instead.
const test = require('node:test');
const assert = require('node:assert/strict');

const load = () => import('../lib/infographicPick.mjs');
const USE_CASE = { Name: 'Faster approvals', Solution: 'Score each request. Route the low-risk ones straight through.', 'Business Value': '$2M saved a year', Beneficiary: 'Operations' };
const broken = (IG, pick) => [
  ...(pick && IG.validatePick(pick) ? [] : ['the pick is not valid']),
  ...(pick && pick.steps && pick.steps.length >= 2 ? [] : ['fewer than two steps']),
];

test('REQ-0912 must-fail: a blank pick is caught', async () => {
  const IG = await load();
  assert.deepEqual(broken(IG, { scenario: 'isometric', title: '', steps: [] }), ['the pick is not valid', 'fewer than two steps']);
  assert.deepEqual(broken(IG, null), ['the pick is not valid', 'fewer than two steps']);
});

test('REQ-0912 must-keep: junk input still gives a valid pick built from the use case, and a forced concept wins', async () => {
  const IG = await load();
  const pick = IG.fallbackFromUseCase(USE_CASE);
  assert.deepEqual(broken(IG, pick), []);
  assert.equal(pick.title, 'Faster approvals');
  assert.equal(pick.hero.value, '$2M');
  assert.deepEqual(broken(IG, IG.fallbackFromUseCase(null)), []);
  assert.equal(IG.fallbackFromUseCase(USE_CASE, 'funnel').scenario, 'funnel');
});
