import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mutated } from './mutate.mjs';

const SAME = 'export const MOTION_LEVELS';

test('REQ-541: a count_up whose target is not a number shows the same text as the static end state', async () => {
  const m = await mutated('viz/motion.js', SAME, SAME);
  for (const bad of [undefined, null, NaN, 'n/a']) {
    assert.ok(Object.is(m.useCountUp(bad, true), m.useCountUp(bad, false)), `target ${String(bad)} while running`);
  }
});

test('REQ-541 must-keep: a numeric target still starts the count at zero and ends at the target', async () => {
  const m = await mutated('viz/motion.js', SAME, SAME);
  assert.equal(m.useCountUp(42, true), 0);
  assert.equal(m.useCountUp(42, false), 42);
});
