import { test } from 'node:test';
import assert from 'node:assert/strict';
import { menuSections } from '../src/modes.js';

test('REQ-392: the side menu never lists an Agent entry', () => {
  assert.deepEqual(menuSections(['agent', 'dashboard', 'work', 'settings']), ['dashboard', 'work', 'settings']);
  assert.deepEqual(menuSections(undefined), []);
});
