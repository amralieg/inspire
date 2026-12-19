// REQ-257: Accept on a suggestion is In progress, never the Merge choice. The Merge tab holds merged (Done) rows,
// and its rows carry Unmerge. A walk that expects an accepted row under "Merge" reads the wrong tab.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ACCEPTED, UNACCEPTED, REOPENED, UNASSIGN_VALUES, undoWordOf, acceptable } from '../src/records.js';
import { tabChoice } from '../src/links.js';

const kind = JSON.parse(readFileSync(new URL('../../examples/entity_matching.json', import.meta.url), 'utf8'));
const meta = kind.records;

test('Accept writes In progress, not the Merge choice', () => {
  const merge = tabChoice(meta.choices, 'merge');
  assert.equal(merge.status, 'Done');
  assert.notEqual(ACCEPTED.action_status, merge.status);
  assert.equal(ACCEPTED.action_status, 'In progress');
  assert.equal('choice' in ACCEPTED, false);
});

test('merged rows undo with the word Unmerge, accepted rows undo with Undo, closed rows can Reopen and clear an owner', () => {
  assert.equal(undoWordOf(meta, true), 'Unmerge');
  assert.equal(UNACCEPTED.action_status, 'New');
  assert.equal(REOPENED.action_status, 'New');
  assert.deepEqual(UNASSIGN_VALUES, { action_owner: '' });
  assert.equal(acceptable(meta, { [meta.action]: 'Merge', _inspire_version: 1, _inspire_status: 'Done' }), false);
});
