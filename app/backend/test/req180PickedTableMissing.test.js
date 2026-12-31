// REQ-180: a picked table in a missing catalog is named by its own name, never by the information_schema view that failed.
const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');

const PICKED = 'amr_ali.sales.orders';
const MISSING = '[TABLE_OR_VIEW_NOT_FOUND] The table or view `amr_ali`.`information_schema`.`columns` cannot be found. SQLSTATE: 42P01; line 1 pos 24';

test('REQ-180: the missing-catalog error names the picked table and not information_schema', () => {
  const named = I.pickedTableError(new Error(MISSING), PICKED);
  assert.match(named.message, /`amr_ali`\.`sales`\.`orders` cannot be found/);
  assert.doesNotMatch(named.message, /information_schema/);
  assert.equal(named.statusCode, 400);
});

test('REQ-180: an error that is not a missing object passes through unchanged', () => {
  const other = new Error('boom');
  assert.equal(I.pickedTableError(other, PICKED), other);
});
