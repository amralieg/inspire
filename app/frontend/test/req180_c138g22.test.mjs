import test from 'node:test';
import assert from 'node:assert/strict';
import { busySwapRows, typeCheckBusyOf, unusableReasonOf, unusableSwapRows, TYPE_CHECK_BUSY_FALLBACK, UNUSABLE_TYPE_FALLBACK } from '../src/lib/tableUsability.js';

// REQ-180: a table that cannot be used says why in plain words; a busy type check is a "try again", never a verdict on the table.
test('REQ-180 a busy type check is not an unusable verdict, and a usable table has no reason (must-keep)', () => {
  assert.equal(typeCheckBusyOf({ type_check: 'busy' }), true);
  assert.equal(typeCheckBusyOf({ type_check: 'ok' }), false);
  assert.equal(typeCheckBusyOf(null), false);
  assert.equal(unusableReasonOf({ type_check: 'busy', usable: false }), TYPE_CHECK_BUSY_FALLBACK, 'busy wins over usable:false');
  assert.notEqual(unusableReasonOf({ type_check: 'busy' }), UNUSABLE_TYPE_FALLBACK);
  assert.equal(unusableReasonOf({ name: 'orders' }), '');
  assert.equal(unusableReasonOf({ name: 'orders', usable: true }), '');
});

test('REQ-180 swap candidates that are busy or unusable become rows that cannot be chosen, naming the table and the reason', () => {
  const busy = busySwapRows([{ table: 'main.s.a' }, { table: 'main.s.b', reason: 'Checking.' }]);
  assert.deepEqual(busy.map((r) => [r.table, r.type_check, r.unusable_reason]), [['main.s.a', 'busy', TYPE_CHECK_BUSY_FALLBACK], ['main.s.b', 'busy', 'Checking.']]);
  assert.ok(busy.every((r) => unusableReasonOf(r)));
  const bad = unusableSwapRows([{ table: 'main.s.m', reason: 'It is a metric view.' }, { table: 'main.s.n' }]);
  assert.deepEqual(bad.map((r) => [r.table, unusableReasonOf(r)]), [['main.s.m', 'It is a metric view.'], ['main.s.n', UNUSABLE_TYPE_FALLBACK]]);
  assert.deepEqual(busySwapRows(undefined), []);
  assert.deepEqual(unusableSwapRows(undefined), []);
});
