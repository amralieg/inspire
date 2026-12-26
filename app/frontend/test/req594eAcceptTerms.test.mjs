import test from 'node:test';
import assert from 'node:assert/strict';
import { canAcceptAndSave } from '../src/lib/valueFooter.js';

test('the terms step enables the next step only when ticked and idle', () => {
  assert.equal(canAcceptAndSave({ accepted: false, busy: false }), false);
  assert.equal(canAcceptAndSave({ accepted: true, busy: true }), false);
  assert.equal(canAcceptAndSave({ accepted: true, busy: false }), true);
});
