import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compare, countsOf } from '../walk292.mjs';
test('counts read records and rows', () => assert.deepEqual(countsOf('First run: 1,000 records in 3 groups'), [1000]));
test('same count passes', () => assert.deepEqual(compare(['First run: 583 records'], ['First run: 583 records']), []));
test('different counts fail', () => assert.match(compare(['First run: All 583 records'], ['First run: 1,000 records'])[0], /583.*1000/));
test('missing lines fail', () => assert.equal(compare([], []).length, 2));
