import test from 'node:test'; import assert from 'node:assert/strict';
import { peakInflight, verdict, POOL, DIALOG_ALL, DIALOG_GO, confirmAll } from '../walk441a.mjs';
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
test('REQ-441a: the bulk dialog walk picks "All N" then "Calculate N", never the default "Calculate 0"', () => {
  assert.match('All 50, from the defaults', DIALOG_ALL);
  assert.doesNotMatch('Only the 0 with no value', DIALOG_ALL);
  assert.match('Calculate 50', DIALOG_GO);
  assert.doesNotMatch('Calculate 0 ', DIALOG_GO);
  assert.doesNotMatch('Cancel', DIALOG_GO);
});
test('REQ-441a: with a value on some ticked use cases the walk picks All N before confirming', async () => {
  const log = [];
  const loc = (n) => ({ check: async () => log.push(`check ${n}`), click: async () => log.push(`click ${n}`) });
  const dlg = { isVisible: async () => true, getByRole: (role, o) => loc(`${role} ${o.name}`) };
  assert.equal(await confirmAll(dlg), true);
  assert.deepEqual(log, ['check radio /^All \\d+/', 'click button /^Calculate \\d+$/']);
  assert.equal(await confirmAll({ isVisible: async () => false }), false);
});
