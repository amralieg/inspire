import test from 'node:test';
import assert from 'node:assert/strict';
import { stakeLabel } from '../src/lib/targetKpi.js';

test('REQ-208 the value-at-stake label never reads "undefined at stake"', () => {
  assert.equal(stakeLabel({}), 'Value at stake');
  assert.equal(stakeLabel('money'), 'At stake');
  assert.equal(stakeLabel(null), 'At stake');
  assert.equal(stakeLabel({ kind: 'money' }), 'Value at stake');
  assert.equal(stakeLabel({ kind: 'hours' }), 'Hours at stake');
});
