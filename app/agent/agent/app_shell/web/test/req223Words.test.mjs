// REQ-223 pin (no browser): the undo word is one shared source. A kind's own word (Unmerge) wins, a closed record says Reopen,
// any other reversible change says Undo, and Unassign / Wake now are the decided labels. Fails if undoWordOf is reverted to a fixed "Undo it".
import test from 'node:test';
import assert from 'node:assert/strict';
import { undoWordOf, WAKE_WORD, REOPEN, needsReopen } from '../src/records.js';

test('a kind names its own undo word, which the trigger and the confirm both read', () => {
  assert.equal(undoWordOf({ undo: 'Unmerge' }), 'Unmerge');
  assert.equal(undoWordOf({ undo: 'Unmerge' }, true), 'Unmerge');
});

test('without a kind word a closed record says Reopen and a reversible change says Undo, never "Undo it"', () => {
  assert.equal(undoWordOf({}, true), 'Reopen');
  assert.equal(undoWordOf(undefined), 'Undo');
  assert.equal(REOPEN, 'Reopen');
  assert.notEqual(undoWordOf({}), 'Undo it');
});

test('a snooze clears with Wake now, and a row whose undo already reads Reopen needs no second Reopen', () => {
  assert.equal(WAKE_WORD, 'Wake now');
  assert.equal(needsReopen({}, 'b1'), false);
  assert.equal(needsReopen({ undo: 'Unmerge' }, 'b1'), true);
});
