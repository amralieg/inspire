import { test } from 'node:test';
import assert from 'node:assert/strict';
import { doneText, COULD_NOT, QUICK_CLOSE } from '../src/records.js';

test('REQ-218: a record closed as Could not fix says in plain words what that means and what happens next', () => {
  assert.equal(COULD_NOT, 'Could not fix');
  assert.equal(QUICK_CLOSE.could_not[0], 'Could not fix', 'the close button and the status carry one wording');
  assert.equal(doneText({ action_status: COULD_NOT }), 'Marked as could not fix. The next run still checks it.');
  assert.equal(doneText({ action_status: COULD_NOT, action_outcome: 'Still flagged' }), 'Marked as could not fix. A later run still flags it.');
  assert.equal(doneText({ action_status: COULD_NOT, action_outcome: 'Resolved' }), 'Marked as could not fix. A later run found it resolved anyway.');
});

test('REQ-218: a record with no status set shows no could-not-fix text, and an open record is not worded as closed', () => {
  assert.doesNotMatch(doneText({}), /could not fix/i);
  assert.doesNotMatch(doneText({ action_status: 'Open' }), /could not fix/i);
  assert.match(doneText({ action_status: COULD_NOT }), /^Marked as could not fix\./);
});
