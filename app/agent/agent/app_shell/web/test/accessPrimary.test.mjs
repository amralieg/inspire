import { test } from 'node:test';
import assert from 'node:assert/strict';
import { accessPrimary } from '../src/plainText.js';

test('REQ-082: the card has one primary action: grant when the person can, else copy the SQL, else check again', () => {
  assert.equal(accessPrimary({ you_can_grant: true, sql: 'GRANT' }), 'grant');
  assert.equal(accessPrimary({ you_can_grant: false, sql: 'GRANT' }), 'copy');
  assert.equal(accessPrimary({ you_can_grant: false, sql: '' }), 'check');
  assert.equal(accessPrimary(null), 'check');
});
