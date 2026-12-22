import test from 'node:test';
import assert from 'node:assert/strict';
import { windowChoiceOf } from '../src/lib/moneyDefaults.js';

test('REQ-141: the closed-periods box keeps the number typed or picked, and empty means every closed period', () => {
  assert.equal(windowChoiceOf('12 months'), '12');
  assert.equal(windowChoiceOf(' last 6'), '6');
  assert.equal(windowChoiceOf('All closed periods'), '');
  assert.equal(windowChoiceOf(''), '');
  assert.equal(windowChoiceOf(undefined), '');
});
