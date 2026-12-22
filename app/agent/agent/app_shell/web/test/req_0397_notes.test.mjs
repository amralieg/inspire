import { test } from 'node:test';
import assert from 'node:assert/strict';
import { noteBoxes } from '../src/records.js';

test('REQ-397: the record form shows exactly one note box in every state', () => {
  for (const [kind, closing] of [['open', false], ['done', true], ['done', false], ['dismissed', true], ['dismissed', false]]) {
    assert.equal(noteBoxes(kind, closing).length, 1, `${kind}/${closing}`);
  }
  assert.deepEqual(noteBoxes('dismissed', true), ['dismiss_reason']);
  assert.deepEqual(noteBoxes('done', true), ['realized_note']);
  assert.deepEqual(noteBoxes('open', false), ['action_note']);
});
