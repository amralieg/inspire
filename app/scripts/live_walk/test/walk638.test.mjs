// REQ-638: the walk's verdicts catch an empty reason, a move that took other items, an emptied list and a silent empty state.
import test from 'node:test'; import assert from 'node:assert/strict';
import { reasonFailures, moveFailures, emptyFailures } from '../walk638Verdict.mjs';
test('reason: a blank reason fails, a given one passes', () => {
  assert.equal(reasonFailures([{ fqn: 'c.s', reason: '' }]).length, 1);
  assert.deepEqual(reasonFailures([{ fqn: 'c.s', reason: 'audit data' }]), []);
});
test('move: only the clicked schema leaves; others stay', () => {
  const before = ['c.a', 'c.a.t1', 'c.b'];
  assert.deepEqual(moveFailures(before, ['c.b'], 'c.a'), []);
  assert.ok(moveFailures(before, [], 'c.a').length >= 2); // c.b vanished and the list emptied
  assert.ok(moveFailures(before, before, 'c.a').length === 1); // nothing moved
});
test('empty: a one-line why passes; none or multi-line fails', () => {
  assert.deepEqual(emptyFailures('Nothing is left out because x.'), []);
  assert.equal(emptyFailures('').length, 1);
  assert.equal(emptyFailures('a\nb').length, 1);
});
