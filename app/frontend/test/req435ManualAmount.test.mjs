// REQ-435: the number typed into the value box. Calls the check the edit form uses before it saves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { manualProblem } from '../src/lib/valueWizard.js';

test('REQ-435: a number below zero is refused in the form, the same as the server refuses it', () => {
  assert.equal(manualProblem({ amount: '-5', by: 'Sam', reason: 'audit' }), 'The number cannot be below zero.');
});
test('REQ-435 must-keep: a good number saves, and a missing part is named', () => {
  assert.equal(manualProblem({ amount: '0', by: 'Sam', reason: 'audit' }), '');
  assert.equal(manualProblem({ amount: '1200.5', by: 'Sam', reason: 'audit' }), '');
  assert.equal(manualProblem({ amount: '', by: '', reason: 'x' }), 'Fill in the number, by whom.');
  assert.equal(manualProblem({ amount: 'abc', by: 'Sam', reason: 'x' }), 'Fill in the number.');
});
