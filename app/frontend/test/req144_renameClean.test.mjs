import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/renameClean.js';

test('144 renameClean', () => {
  const { cleanName } = m;
  assert.equal(cleanName('New nameOld name', 'Old name'), 'New name');
  assert.equal(cleanName('Old name', 'Old name'), 'Old name');
  assert.equal(cleanName('Other', 'Old name'), 'Other');
});
