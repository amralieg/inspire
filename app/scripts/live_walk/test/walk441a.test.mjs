import test from 'node:test'; import assert from 'node:assert/strict';
import { peakInflight, verdict, POOL } from '../walk441a.mjs';
const s = (n) => Array.from({ length: n }, () => ({ t: 'start' })); const e = (n) => Array.from({ length: n }, () => ({ t: 'end' }));
test('REQ-441a: the peak counts requests open together', () => {
  assert.equal(peakInflight([...s(4), ...e(1), ...s(1), ...e(4)]), 4);
  assert.equal(peakInflight([...s(1), ...e(1), ...s(1), ...e(1)]), 1);
});
test('REQ-441a: exactly four in flight passes; one-at-a-time, five at once or too few ticked fail', () => {
  assert.equal(POOL, 4);
  assert.equal(verdict(4, 6), null);
  assert.match(verdict(1, 6), /peak of 1/);
  assert.match(verdict(5, 6), /peak of 5/);
  assert.match(verdict(4, 3), /need 5 or more/);
});
