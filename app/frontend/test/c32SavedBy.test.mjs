// c32_val1 RC7W-W4-08 (T-VAL-06): the value history never shows a raw user id.
import test from 'node:test';
import assert from 'node:assert/strict';
import { savedByText } from '../src/lib/valueLabels.js';

test('a raw user id reads You; an email or a name is kept', () => {
  assert.equal(savedByText('24987b09-1027-4a1c-9b2e-5d7f0c1e8a33'), 'You');
  assert.equal(savedByText('a.person@example.com'), 'a.person@example.com');
  assert.equal(savedByText(''), '');
});
