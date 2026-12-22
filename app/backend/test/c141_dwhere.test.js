const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');

const spec = (money) => ({
  use_case_id: 'N01-U01', use_case_name: 'Predict churn', vibes: 'Show churn by region',
  config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' },
  outputs: { dashboard: true, app: true, app_name: 'churn-desk', app_access: 'sp', app_owners: [] }, money,
});

test('D-WHERE: a Gains only rule with no sign is refused at build with a plain reason, and with a sign it builds', () => {
  const refused = I.validateImplementSpec(spec({ rule: 'gains' }));
  assert.ok(refused.errors.some((e) => /Gains only needs a sign, so pick the column/.test(e)), refused.errors.join(' | '));
  assert.ok(!refused.errors.some((e) => /gains needs/.test(e)));
  const built = I.validateImplementSpec(spec({ rule: 'gains', sign: { kind: 'column', column: 'gain_flag' } }));
  assert.ok(!built.errors.some((e) => /Gains only/.test(e)), built.errors.join(' | '));
});
