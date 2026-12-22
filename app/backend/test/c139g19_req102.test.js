// REQ-102: the Measure step takes each way to say how value is measured, and a made-up method is refused.
const test = require('node:test');
const assert = require('node:assert/strict');
const moneyRule = require('../lib/moneyRule');

const cur = { currency: 'USD' };
const WAYS = [
  { method: 'fixed', amount: 120, ...cur },
  { method: 'column', column: 'amount', ...cur },
  { method: 'equation', expression: 'quantity * unit_price - discount', ...cur },
];
// Returns the list of broken expectations for a validator, empty when it keeps the ask.
const broken = (valueProblems) => [
  ...WAYS.filter((v) => valueProblems(v).length).map((v) => `refused ${v.method}`),
  ...(valueProblems({ method: 'guess', ...cur }).length ? [] : ['accepted a made-up method']),
];

test('must-fail: a validator that accepts every method is caught', () => {
  assert.deepEqual(broken(() => []), ['accepted a made-up method']);
  assert.ok(broken((v) => (v.method === 'equation' ? ['no'] : [])).includes('refused equation'));
});

test('must-keep: the real Measure validator accepts fixed, column and equation, refuses a made-up method', () => {
  assert.deepEqual(broken(moneyRule.valueProblems), []);
});

test('must-keep: a vibe sentence is turned into a value the validator accepts', () => {
  const { parseDescription } = require('../lib/moneyDescribe');
  const reply = { choices: [{ message: { content: '{"explanation":"A lost booking costs 120.","value":{"method":"fixed","amount":120,"currency":"USD"}}' } }] };
  const out = parseDescription(reply, ['amount']);
  assert.deepEqual(out.problems, []);
  assert.deepEqual(out.value, { method: 'fixed', amount: 120, currency: 'USD' });
});
