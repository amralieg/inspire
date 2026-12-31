import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compare, countsOf, reviewFirstRun } from '../walk292.mjs';
test('counts read records and rows', () => assert.deepEqual(countsOf('First run: 1,000 records in 3 groups'), [1000]));
test('same count passes', () => assert.deepEqual(compare(['First run: 583 records'], ['First run: 583 records']), []));
test('different counts fail', () => assert.match(compare(['First run: All 583 records'], ['First run: 1,000 records'])[0], /583.*1000/));
test('missing lines fail', () => assert.equal(compare([], []).length, 2));
test('Review row with the value on the next line is read as a Plan line', () => {
  const plan = reviewFirstRun('Data groups\naccounts.currency\nChange\nFirst run\n88,382 records in 1 whole group\nChange\nResult table');
  assert.deepEqual(plan, ['First run: 88,382 records in 1 whole group']);
  assert.deepEqual(compare(['First run covers 88,382 records in 1 whole group.'], plan), []);
});
test('Review row separated from its value by a blank line is read as a Plan line', () => {
  assert.deepEqual(reviewFirstRun('Change\n\nFirst run\n\n88,382 records in 1 whole group\n\nChange'), ['First run: 88,382 records in 1 whole group']);
});
