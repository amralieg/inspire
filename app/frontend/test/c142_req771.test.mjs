import test from 'node:test';
import assert from 'node:assert/strict';
import { manualValueProblem } from '../src/lib/manualValue.js';

test('a manual value needs a number, who set it and why', () => {
  assert.equal(manualValueProblem({ amount: '1200', by: 'Sam', reason: 'finance sign-off' }), '');
  assert.equal(manualValueProblem({ amount: '0', by: 'Sam', reason: 'none expected' }), '');
  assert.equal(manualValueProblem({ amount: '', by: '', reason: '' }), 'Fill in the number, by whom, the reason.');
  assert.equal(manualValueProblem({ amount: '5', by: ' ', reason: 'x' }), 'Fill in by whom.');
});

test('a negative or non-numeric number is refused', () => {
  assert.equal(manualValueProblem({ amount: '-5', by: 'Sam', reason: 'x' }), 'The number cannot be negative.');
  assert.equal(manualValueProblem({ amount: 'abc', by: 'Sam', reason: 'x' }), 'Fill in the number.');
});
