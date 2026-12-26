// REQ-506 (D-C164-R56): a simpler generated App. The avatar menu lists no Dashboard place when Screen already lands on the dashboard.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { menuPlaces } from '../src/modes.js';

test('REQ-506: a page without Work has no Dashboard place in the menu (Screen opens it); a page with Work keeps it', () => {
  assert.deepEqual(menuPlaces(['dashboard', 'runs', 'settings']), []);
  assert.deepEqual(menuPlaces(['dashboard', 'plan', 'settings']), ['plan']);
  assert.deepEqual(menuPlaces(['dashboard', 'work', 'plan', 'settings']), ['dashboard', 'plan']);
});
