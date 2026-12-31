import test from 'node:test';
import assert from 'node:assert/strict';
import { judge284 } from '../walk284.mjs';

const ok = 'Data Filters: Sales only. Run finished. Strategy Alignment written.';

test('REQ-284: a finished run with a Data Filters label and every document written passes', () => {
  assert.deepEqual(judge284(ok), []);
});

test('REQ-284: any unwritten document with no plain reason fails, not only two names', () => {
  assert.equal(judge284('Data Filters: x. Run finished. Not written: Executive Summary.').length, 1);
  assert.equal(judge284('Data Filters: x. Run finished. Not written: Strategy Alignment.').length, 1);
});

test('REQ-284: an unwritten document with a plain reason passes', () => {
  assert.deepEqual(judge284('Data Filters: x. Run finished. Not written: Executive Summary because the filter left no rows.'), []);
});

test('REQ-284: a run without a Data Filters label fails', () => {
  assert.ok(judge284('Run finished. Strategy Alignment written.').some((f) => /Data Filters/.test(f)));
});

test('REQ-284: a document that did not finish names a plain reason', () => {
  assert.equal(judge284('Data Filters: x. Run finished. Cost Model did not finish.').length, 1);
  assert.deepEqual(judge284('Data Filters: x. Run finished. Cost Model did not finish: no rows after the filter.'), []);
});
