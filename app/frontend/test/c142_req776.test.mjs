import test from 'node:test';
import assert from 'node:assert/strict';
import { askControlOf } from '../src/lib/askControl.js';

test('REQ-776: a number read from the data still gets a slider, starting at the data figure', () => {
  const c = askControlOf({ id: 'a', source: 'data' }, undefined, 1200);
  assert.equal(c.slider, true);
  assert.equal(c.fromData, true);
  assert.equal(c.value, 1200);
});
test('REQ-776: a value the user moved wins over the data figure; an estimate keeps its slider', () => {
  assert.equal(askControlOf({ source: 'data' }, 900, 1200).value, 900);
  const e = askControlOf({ source: 'estimate' }, 5, null);
  assert.deepEqual([e.slider, e.fromData, e.value], [true, false, 5]);
});
