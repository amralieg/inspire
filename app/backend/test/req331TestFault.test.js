const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');

const BASE = {
  use_case_id: 'N01-U01',
  use_case_name: 'Predict churn',
  config: { warehouse_id: 'wh1', result_table: 'main.inspire.n01_u01_out' },
  outputs: { dashboard: true, inspire_url: 'https://inspire.example.com' },
};

test('REQ-331: test_fault is dropped when absent or false', () => {
  for (const spec of [BASE, { ...BASE, test_fault: false }]) {
    const got = I.validateImplementSpec(spec);
    assert.deepEqual(got.errors, []);
    assert.equal('test_fault' in got.spec, false);
  }
});

test('REQ-331: test_fault is kept only when true and refused when not a boolean', () => {
  const on = I.validateImplementSpec({ ...BASE, test_fault: true });
  assert.deepEqual(on.errors, []);
  assert.equal(on.spec.test_fault, true);
  const bad = I.validateImplementSpec({ ...BASE, test_fault: 'yes' });
  assert.equal(bad.errors.some((e) => e.startsWith('test_fault must be true or false')), true);
});
