// RC5-BLD-01 (one verdict on every step: the row minimum is a note that says "you can still go on", never a block) and REQ-256 (source refusal wording).
// Fail before: the last step said "Build is blocked" and dataMinimumBlocks disabled Build while step 3 said "you can still go on".
import test from 'node:test';
import assert from 'node:assert/strict';
import * as W from '../src/lib/implementWizard.js';

const { tooFewRowsText, SOURCE_REFUSED_REASON } = W;

const forecast17 = { row_count: 3333, period_count: 17, minimum_rows: 60, skipped: false };

test('a forecast with 17 distinct dates against a 60 minimum gets one note on every step: both numbers, "you can still go on", no block', () => {
  assert.equal(tooFewRowsText(forecast17), 'Only 17 distinct dates are in this scope, fewer than the 60 this use case needs; you can still go on.');
  assert.equal(W.dataMinimumBlocks, undefined, 'no function turns the row minimum into a block');
  assert.equal(W.dataMinimumRefusalText, undefined, 'no second, blocking wording for the last step');
});

test('enough distinct dates, an unchecked count, an empty source or no minimum give no note', () => {
  assert.equal(tooFewRowsText({ row_count: 70, period_count: 61, minimum_rows: 60 }), '');
  assert.match(tooFewRowsText({ row_count: 40, minimum_rows: 100 }), /40 rows/);
  assert.equal(tooFewRowsText({ skipped: true, unchecked: 'could not count', minimum_rows: 60 }), '');
  assert.equal(tooFewRowsText(null), '');
  assert.equal(tooFewRowsText({ row_count: 0, period_count: 0, minimum_rows: 60 }), '', 'an empty source is no data yet');
});

test('the source refusal keeps the grant wording (the built-in samples copy wording is gone, D-c23-01)', () => {
  assert.match(SOURCE_REFUSED_REASON, /Grant access first/);
});
