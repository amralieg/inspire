// REQ-442: the wizard's Calculate now button says why it is waiting or off. Calls the function the dialog's button reads.
import test from 'node:test';
import assert from 'node:assert/strict';
import { calcNowWhy } from '../src/lib/valueWizard.js';

test('REQ-442: a button that is off while saving or working out says that, not the usual hint', () => {
  assert.match(calcNowWhy({ busy: true, ready: true, anyOn: true }), /Saving/);
  assert.match(calcNowWhy({ calcWaiting: true, ready: false, facts: {} }), /Working out the numbers for this use case/);
});
test('REQ-442 must-keep: the hints for an idle button stay', () => {
  assert.match(calcNowWhy({ ready: false, facts: null }), /reading your data/);
  assert.match(calcNowWhy({ ready: false, facts: {}, page: 'data', scopeDone: false }), /filter/);
  assert.match(calcNowWhy({ ready: true, anyOn: false }), /Tick a kind/);
  assert.match(calcNowWhy({ ready: true, anyOn: true }), /provisional estimate/);
});
