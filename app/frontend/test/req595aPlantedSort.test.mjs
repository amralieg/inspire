import test from 'node:test';
import assert from 'node:assert/strict';
import { loadMutated } from './ui/mutatedModule.mjs';

function check(m) {
  const sorted = (sign) => [5, null, 9].sort((a, b) => m.compareNullsLast(a, b, sign));
  assert.deepEqual(sorted(-1), [9, 5, null], 'value high to low, no value last');
  assert.deepEqual(sorted(1), [5, 9, null], 'value low to high, no value last');
}

test('REQ-595a must-keep: sorting by value keeps use cases with no value last in both directions', async () => {
  check(await loadMutated('reviewFigures.js'));
});

test('REQ-595a must-fail: a copy that sorts no value first is caught', async () => {
  const m = await loadMutated('reviewFigures.js', '(x == null ? (y == null ? 0 : 1) : y == null ? -1 :', '(x == null ? (y == null ? 0 : -1) : y == null ? 1 :');
  assert.throws(() => check(m), assert.AssertionError);
});
