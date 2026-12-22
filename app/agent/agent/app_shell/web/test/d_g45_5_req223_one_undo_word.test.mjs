import { test } from 'node:test';
import assert from 'node:assert/strict';
import { batchesIntro, undoWordOf } from '../src/records.js';

test('REQ-223 D-UNDO: the Recent changes text repeats the one undo word the buttons use', () => {
  assert.match(batchesIntro({ undo: 'Unmerge' }), /^Each change made to many records at once, newest first\. Unmerge puts the records back/);
  assert.match(batchesIntro({}), / Undo puts the records back/);
  assert.equal(undoWordOf({ undo: 'Unmerge' }), 'Unmerge');
});
