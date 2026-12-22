import test from 'node:test';
import assert from 'node:assert/strict';
import { numberUseCases, parseUseCaseText } from '../src/lib/matchReport.js';

test('a use case listed twice is matched once', () => {
  const got = numberUseCases(parseUseCaseText('Churn: who leaves\n- churn: who leaves\n2. Fraud'));
  assert.equal(got.total, 2);
  assert.deepEqual(got.useCases.map((u) => [u.input_no, u.name]), [[1, 'Churn'], [2, 'Fraud']]);
});

test('the same name with a different description is a different use case', () => {
  assert.equal(numberUseCases(parseUseCaseText('Churn: retail\nChurn: telco')).total, 2);
});
