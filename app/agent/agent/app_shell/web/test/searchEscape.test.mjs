import { test } from 'node:test';
import assert from 'node:assert/strict';
import { searchAfterKey } from '../src/plainText.js';

test('Escape in a filled Work list search box clears it; other keys and an empty box leave it alone', () => {
  assert.equal(searchAfterKey('Escape', 'abc'), '');
  assert.equal(searchAfterKey('Escape', ''), null);
  assert.equal(searchAfterKey('a', 'abc'), null);
});
