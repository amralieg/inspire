const test = require('node:test');
const assert = require('node:assert/strict');
const VCP = require('../lib/valueCasePlan');

const COLUMNS = [{ column_name: 'region', data_type: 'STRING', ordinal_position: 1 }, { column_name: 'amount', data_type: 'DOUBLE', ordinal_position: 2 }];
const reply = (body) => ({ choices: [{ message: { content: JSON.stringify(body) } }] });

test('a use case the model ticked no kind for still gets the kind it names', () => {
  const plan = VCP.planFrom(reply({ case_noun: 'claim', metrics: [{ id: 'total', column: 'amount', agg: 'sum', label: 'Total' }], drivers: [] }), COLUMNS);
  assert.ok(plan.drivers.every((d) => !d.on));
  const got = VCP.withKindOn(plan, { use_case: 'Reduce fraud loss on claims', statement: 'flag risk' });
  assert.deepEqual(got.drivers.filter((d) => d.on).map((d) => d.id), ['risk_avoided']);
});

test('a plan with a kind already ticked is kept as the model made it', () => {
  const plan = VCP.planFrom(reply({ drivers: [{ id: 'revenue_uplift', on: true, asks: [] }] }), COLUMNS);
  assert.deepEqual(VCP.withKindOn(plan, { use_case: 'Reduce fraud loss' }).drivers.filter((d) => d.on).map((d) => d.id), ['revenue_uplift']);
});
