import test from 'node:test';
import assert from 'node:assert/strict';
import { themeModeOf } from '../../src/lib/docgen/themeMode.js';

test('REQ-525: only light and dark are themes; anything else reads as light', () => {
  assert.equal(themeModeOf('dark'), 'dark');
  assert.equal(themeModeOf('sepia'), 'light');
  assert.equal(themeModeOf(undefined), 'light');
});
