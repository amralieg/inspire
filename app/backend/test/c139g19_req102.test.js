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

// Loads moneyRule.js from its real source with one line changed, so the planted regression runs through the real code.
const loadMutated = (from, to) => {
  const fs = require('node:fs');
  const path = require('node:path');
  const Module = require('node:module');
  const file = require.resolve('../lib/moneyRule');
  const src = fs.readFileSync(file, 'utf8');
  assert.ok(src.includes(from), 'the line to mutate is still in moneyRule.js');
  const m = new Module(file, module);
  m.filename = file;
  m.paths = Module._nodeModulePaths(path.dirname(file));
  m._compile(src.replace(from, to), file);
  return m.exports;
};

test('must-fail: the real validator with its method check removed, or its equation check removed, is caught', () => {
  const noMethodCheck = loadMutated('!VALUE_METHODS.includes(value.method)', 'false');
  assert.ok(broken(noMethodCheck.valueProblems).includes('accepted a made-up method'));
  const noEquation = loadMutated("value.method === 'equation') { const compiled", "value.method === 'never') { const compiled");
  assert.equal(noEquation.valueProblems({ method: 'equation', expression: 'quantity * ) (', ...cur }).length, 0, 'the mutation really drops the equation check');
  assert.ok(moneyRule.valueProblems({ method: 'equation', expression: 'quantity * ) (', ...cur }).length > 0, 'the real validator refuses a broken equation');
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
