import test from 'node:test'; import assert from 'node:assert/strict';
import { RUNNING, IDLE_CALC, ALL_OPTION } from '../walk441.mjs';
test('REQ-784: the bar label of a running value run is never the idle Calculate label the walk clicks', () => {
  assert.ok(RUNNING.test('A value run is going: 7 of 15'));
  assert.ok(!IDLE_CALC.test('A value run is going: 7 of 15'));
  assert.ok(IDLE_CALC.test('Calculate value for 3'));
});
test('REQ-784: the dialog option that replaces held values is found by its label', () => {
  assert.ok(ALL_OPTION.test('All 3, from the defaults'));
  assert.ok(!ALL_OPTION.test('Only the 0 with no value'));
});
