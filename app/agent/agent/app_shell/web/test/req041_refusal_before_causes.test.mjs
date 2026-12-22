import { test } from 'node:test';
import assert from 'node:assert/strict';
import { failureCausesLoaded, splitTechnical } from '../src/plainText.js';

test('REQ-041: before the causes chunk loads, a refusal card is one plain sentence naming your data owner', () => {
  assert.equal(failureCausesLoaded(), false);
  const { plain, details } = splitTechnical('PERMISSION_DENIED: User does not have SELECT on table main.s.t. The table owner is jane.doe@example.com');
  assert.match(plain, /your data owner/);
  assert.ok(!plain.includes('@') && !/PERMISSION_DENIED|SELECT on/.test(plain), plain);
  assert.equal(plain.split(/(?<=\.)\s/).length, 1, plain);
  assert.match(details[0], /PERMISSION_DENIED/);
});
