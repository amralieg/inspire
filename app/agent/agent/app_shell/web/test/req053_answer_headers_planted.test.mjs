import test from 'node:test';
import assert from 'node:assert/strict';
import { answerColumns } from '../src/genieAnswerView.js';

const ANSWER = { columns: [{ name: 'SUM_INCREMENTAL_VALUE', type: 'DECIMAL' }, { name: 'sum(incremental_value)', type: 'DECIMAL' }, { name: 'product_name', type: 'STRING' }], rows: [] };
const rawHeaders = (answer) => answer.columns.map((c) => ({ label: c.name }));
const plain = (headers) => headers.every((h) => !/[A-Z]{2,}_[A-Z]|_|\(|^[A-Z ]+$/.test(h.label));

test('REQ-053 planted: raw SQL aliases as headers fail the plain-words check', () => {
  assert.equal(plain(rawHeaders(ANSWER)), false);
});

test('REQ-053 real: Genie answer headers are plain words, never upper-cased aliases', () => {
  const headers = answerColumns(ANSWER);
  assert.equal(plain(headers), true, headers.map((h) => h.label).join(' | '));
  assert.ok(!headers.some((h) => /^SUM INCREMENTAL VALUE$/.test(h.label)));
  assert.equal(headers[1].label, 'Total incremental value');
});
