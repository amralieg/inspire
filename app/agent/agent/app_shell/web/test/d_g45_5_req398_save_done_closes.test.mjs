import { test } from 'node:test';
import assert from 'node:assert/strict';
import { closesAfterSave, statusKind } from '../src/records.js';

const doneStatus = 'Done';

test('REQ-398: saving the Action form with a done status closes the record panel', () => {
  assert.equal(statusKind(doneStatus), 'done');
  assert.equal(closesAfterSave({ action_status: 'New' }, { status: doneStatus }, { ok: true }), true);
});

test('REQ-398 must-keep: a failed save, an unchanged done status, or a non-done status leaves the panel open', () => {
  assert.equal(closesAfterSave({ action_status: 'New' }, { status: doneStatus }, null), false);
  assert.equal(closesAfterSave({ action_status: doneStatus }, { status: doneStatus }, { ok: true }), false);
  assert.equal(closesAfterSave({ action_status: 'New' }, { status: 'New' }, { ok: true }), false);
});
