const test = require('node:test');
const assert = require('node:assert/strict');
const { readPermissions } = require('../lib/ucReads');

process.env.DATABRICKS_CLIENT_ID = 'app-client-id';

test('REQ-456: the Permission Required reason for an App that cannot read a table says Inspire, never the internal link', () => {
  const { permissions } = readPermissions({ headers: {}, dbTokenKind: 'app' }, ['main.sales.orders']);
  assert.equal(permissions.length, 1);
  assert.match(permissions[0].why, /^The Inspire App cannot read main\.sales\.orders yet\.$/);
  assert.doesNotMatch(permissions[0].why, /go\/inspire/);
});
