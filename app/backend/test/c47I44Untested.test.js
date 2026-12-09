// c47 i44 (INS-AMR-21 batch 2): backend test for an ask the coverage map listed with no automated test. The name starts with its REQ id.
const test = require('node:test');
const assert = require('node:assert/strict');
const { valueProblems } = require('../lib/moneyRule');
const { parseDescription } = require('../lib/moneyDescribe');

test('REQ-102: the Measure step accepts each way to say how value is measured (fixed amount, a data column, an equation over columns, a vibe sentence Genie works out) and refuses a made-up method', () => {
  const cur = { currency: 'USD' };
  assert.deepEqual(valueProblems({ method: 'fixed', amount: 120, ...cur }), []);
  assert.deepEqual(valueProblems({ method: 'column', column: 'amount', ...cur }), []);
  assert.deepEqual(valueProblems({ method: 'equation', expression: 'quantity * unit_price - discount', ...cur }), []);
  const reply = { choices: [{ message: { content: '{"explanation":"A lost booking costs 120.","value":{"method":"fixed","amount":120,"currency":"USD"}}' } }] };
  const out = parseDescription(reply, ['amount']);
  assert.deepEqual(out.problems, []);
  assert.deepEqual(out.value, { method: 'fixed', amount: 120, currency: 'USD' });
  assert.notDeepEqual(valueProblems({ method: 'guess', ...cur }), []);
});
