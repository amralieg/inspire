const test = require('node:test');
const assert = require('node:assert');
const VE = require('../lib/valueEstimate');

const spec = { use_case_name: 'Recover at-risk revenue', money: { value: { method: 'fixed', amount: 2, currency: 'USD' } }, config: { result_table: 'c.s.result' } };
const runOf = (id) => VE.estimatesFor({ useCases: [{ id }], specs: new Map([[id, spec]]), measured: {}, baselineOf: async () => 5000000 });

test('REQ-454: two runs whose use cases target the same pool of money count it once in the all-runs total', async () => {
  const answers = [await runOf('uc1'), await runOf('uc2')];
  assert.strictEqual(answers[0].use_cases.uc1.amount, 10000000);
  assert.deepStrictEqual(VE.mergeTotals(answers), { estimated: { USD: 10000000 } });
});

test('REQ-454: two runs with different pools still add up', async () => {
  const other = await VE.estimatesFor({ useCases: [{ id: 'uc3' }], specs: new Map([['uc3', spec]]), measured: {}, baselineOf: async () => 1000 });
  assert.deepStrictEqual(VE.mergeTotals([await runOf('uc1'), other]), { estimated: { USD: 10002000 } });
});
