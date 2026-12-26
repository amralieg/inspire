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

test('REQ-056: no key-column shape leaks its raw id into a sentence, and an unlabelled row falls back to "This record"', () => {
  for (const [row, key] of [[{ id: 7 }, 'id'], [{ customer_key: 55 }, 'customer_key'], [{ storeId: 9 }, 'storeId'], [{ order_no: '1042' }, 'order_no']]) {
    assert.equal(entityName(row, key, { sentence: true }), '', `${key}: no name in a sentence`);
    const said = recordSentenceName(row, { label: key, key });
    assert.equal(said, 'This record', `${key}: ${said}`);
    assert.ok(!said.includes(String(row[key])), `${key}: the raw id is in the sentence`);
  }
  assert.equal(recordSentenceName({ store_id: 9, store_name: '  ' }, { label: 'store_id', key: 'store_id' }), 'This record', 'a blank label counts as no label');
});
