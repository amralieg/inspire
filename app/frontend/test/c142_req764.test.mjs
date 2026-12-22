import test from 'node:test';
import assert from 'node:assert/strict';
import { sortTiles, tileOf } from '../src/lib/matchTiles.js';

const step = (no, sub, result = {}) => ({ stage_name: 'Match Use Cases', step_name: `Match ${no}`, sub_step_name: sub, result_json: { input_no: no, ...result } });

test('a step row that only says complete does not turn a partial verdict green', () => {
  assert.equal(tileOf([step(1, 'complete')], { input_no: 1, verdict: 'partial', confidence: 60 }, 1).status, 'partly matched');
  assert.equal(tileOf([step(1, 'complete')], { input_no: 1, verdict: 'none', confidence: 10 }, 1).status, 'not matched');
  assert.equal(tileOf([step(1, 'complete')], { input_no: 1, verdict: 'full', confidence: 90 }, 1).status, 'matched');
});

test('a running input is still matching, and one with no rows waits', () => {
  assert.equal(tileOf([step(1, 'running')], null, 1).status, 'matching');
  assert.equal(tileOf([], null, 1).status, 'waiting');
});

test('green tiles sit first, then blue, yellow and red', () => {
  const inputs = [1, 2, 3, 4, 5].map((input_no) => ({ input_no }));
  const tiles = new Map([[1, { status: 'not matched' }], [2, { status: 'matching' }], [3, { status: 'matched' }], [4, { status: 'partly matched' }], [5, { status: 'matched' }]]);
  assert.deepEqual(sortTiles(inputs, tiles).map((u) => u.input_no), [3, 5, 4, 2, 1]);
});
