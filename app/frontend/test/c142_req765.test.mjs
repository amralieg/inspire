import test from 'node:test';
import assert from 'node:assert/strict';
import { resultRowsOf } from '../src/lib/matchReport.js';

test('every use case the person passed is listed, those not yet reported as pending', () => {
  const match = { inputs: [{ input_no: 1, name: 'Churn' }, { input_no: 2, name: 'Fraud', description: 'cards' }], reports: [{ input_no: 1, name: 'Churn', verdict: 'full', pieces: [] }] };
  const rows = resultRowsOf(match);
  assert.deepEqual(rows.map((r) => [r.input_no, r.name, !!r.pending]), [[1, 'Churn', false], [2, 'Fraud', true]]);
  assert.equal(rows[1].description, 'cards');
});

test('with no inputs the reports are still listed, and an empty match lists nothing', () => {
  assert.equal(resultRowsOf({ reports: [{ input_no: 3, name: 'X', pieces: [] }] }).length, 1);
  assert.deepEqual(resultRowsOf(null), []);
});
