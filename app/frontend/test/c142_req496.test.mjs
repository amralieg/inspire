import test from 'node:test';
import assert from 'node:assert/strict';
import { canAcceptAndSave } from '../src/lib/valueWizard.js';

test('the value cannot be saved until the terms box is ticked', () => {
  assert.equal(canAcceptAndSave(false, false), false);
  assert.equal(canAcceptAndSave(undefined, false), false);
  assert.equal(canAcceptAndSave('yes', false), false);
});

test('a ticked box saves once; a save already running blocks a second', () => {
  assert.equal(canAcceptAndSave(true, false), true);
  assert.equal(canAcceptAndSave(true, true), false);
});
