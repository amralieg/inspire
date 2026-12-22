import { test } from 'node:test';
import assert from 'node:assert/strict';
import { grantSendTarget } from '../src/lib/implementWizard.js';

test('REQ-041: the grant is sent to "your data owner", never to an email address', () => {
  assert.equal(grantSendTarget({ tables: [{ table: 'c.s.t', owner: 'someone@example.com' }] }), 'your data owner');
  assert.equal(grantSendTarget({ tables: [{ table: 'c.s.t' }] }), 'your data owner');
  assert.equal(grantSendTarget({ tables: [{ table: 'c.s.t', owner: 'Data Stewards' }] }), 'Data Stewards');
});
