import { test } from 'node:test';
import assert from 'node:assert/strict';
import { batchUndoWord } from '../src/records.js';

test('REQ-288: Recent changes names a merge batch undo with the kind word, any other batch Undo', () => {
  const meta = { undo: 'Unmerge' };
  assert.equal(batchUndoWord(meta, { values: { action_status: 'Done', action_choice: 'merge' } }), 'Unmerge');
  assert.equal(batchUndoWord(meta, { values: { action_status: 'Done' } }), 'Undo');
  assert.equal(batchUndoWord({}, { values: { action_choice: 'merge' } }), 'Undo');
});
