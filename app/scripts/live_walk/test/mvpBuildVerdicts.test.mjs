import test from 'node:test';
import assert from 'node:assert/strict';
import { verdict199, verdict329, acceptOpen } from '../mvp_build.mjs';

test('verdict199 fails on an empty grouping and passes on the Global setting', () => {
  assert.equal(verdict199([]).ok, false);
  assert.equal(verdict199(['payment method']).ok, false);
  assert.equal(verdict199(['global grouping']).ok, true);
});
test('a stale Open MVP is not a new build', () => {
  assert.equal(acceptOpen({ isOpen: true, hadOpen: true, seenNotOpen: false }), false);
  assert.equal(acceptOpen({ isOpen: true, hadOpen: true, seenNotOpen: true }), true);
  assert.equal(acceptOpen({ isOpen: true, hadOpen: false, seenNotOpen: false }), true);
});
test('verdict329 matches the exact label, not a substring', () => {
  assert.equal(verdict329(['plan tier'], 'plan_tier').ok, true);
  assert.equal(verdict329(['plan tier extra'], 'plan_tier').ok, false);
});
