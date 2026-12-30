import test from 'node:test';
import assert from 'node:assert/strict';
import { moneyText } from '../src/lib/buildNext.js';

test('REQ-078 a value that is not a finite number is never shown as NaN or Infinity', () => {
  assert.equal(moneyText({ currency: 'USD', amount: NaN }), '');
  assert.equal(moneyText({ currency: 'USD', amount: Infinity }), '');
  assert.equal(moneyText({ currency: 'USD', amount: 1500000 }), 'USD 1.5M');
});

import { createRequire } from 'node:module';
import { withoutStoredCount } from '../src/lib/runOutcome.js';
import { qualityBarCountText } from '../src/lib/qualityBarWording.js';

const { estimateOf } = createRequire(import.meta.url)('../../backend/lib/valueEstimate.js');
const fixed = (amount, app) => ({ app, money: { base: 'USD', value: { method: 'fixed', amount } } });

test('REQ-078: the first rule that carries a money value wins, a rule without one is skipped, and the order of the list decides', () => {
  const none = { app: 'none', money: {} };
  const a = estimateOf({ baseline: 10, rules: [none, fixed(2, 'first'), fixed(5, 'second')] });
  assert.deepEqual([a.status, a.app, a.amount], ['estimated', 'first', 20]);
  const b = estimateOf({ baseline: 10, rules: [none, fixed(5, 'second'), fixed(2, 'first')] });
  assert.deepEqual([b.status, b.app, b.amount], ['estimated', 'second', 50]);
  assert.deepEqual(estimateOf({ baseline: 10, rules: [none] }), { status: 'set_rule' });
});

test('REQ-078: an equation rule says it cannot give a number and is never marked as borrowed', () => {
  const e = estimateOf({ baseline: 10, rules: [{ app: 'own', money: { value: { method: 'column' } } }] });
  assert.deepEqual(e, { status: 'cannot', app: 'own', method: 'column', borrowed: false });
});

test('REQ-165: a stored run message with the old count wording loses it, and the one sentence names the bar the same way on every page', () => {
  assert.equal(withoutStoredCount('4 of 6 use cases meet your Good bar. Next: review them.'), 'Next: review them.');
  assert.equal(withoutStoredCount('2 of 2 use cases found meet the quality bar; one table is empty.'), 'one table is empty.');
  assert.equal(qualityBarCountText(6, 4, 'Good'), '4 of 6 use cases meet your Good bar');
  assert.equal(qualityBarCountText(6, 4), '4 of 6 use cases meet your quality bar');
});
