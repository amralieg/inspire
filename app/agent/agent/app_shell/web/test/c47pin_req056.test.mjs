import { test } from 'node:test';
import assert from 'node:assert/strict';
import { entityName } from '../src/format.js';
import { recordSentenceName } from '../src/records.js';

test('REQ-056: a row with no label never shows its raw record id in a sentence', () => {
  const row = { store_id: 90417 };
  assert.equal(entityName(row, 'store_id', { sentence: true }), '', 'no name in a sentence');
  assert.equal(recordSentenceName(row, { label: 'store_id', key: 'store_id' }), 'This record');
  assert.ok(!recordSentenceName(row, { label: 'store_id', key: 'store_id' }).includes(90417));
  assert.equal(recordSentenceName({ ...row, store_name: 'Harbor Store' }, { label: 'store_id', key: 'store_id' }), 'Harbor Store', 'a labelled row keeps its name');
});
