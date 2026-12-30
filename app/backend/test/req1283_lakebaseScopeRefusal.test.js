const test = require('node:test');
const assert = require('node:assert/strict');
const { lakebaseOffer } = require('../lib/implementControl');

const scope403 = { ok: false, status: 403, data: { error_code: 'PERMISSION_DENIED', message: 'Provided OAuth token does not have required scopes: database' } };

test('REQ-1283: a 403 naming a missing OAuth scope on the Lakebase probe is not a denial for a holder of ALL PRIVILEGES', () => {
  assert.equal(lakebaseOffer(scope403, ['lakebase']).state, 'available');
  assert.equal(lakebaseOffer(scope403, ['lakebase'], { name: 'c', exists: true }).state, 'available');
});

test('REQ-1283: a plain 403 stays denied', () => {
  const got = { ok: false, status: 403, data: { message: 'User does not have permission' } };
  assert.equal(lakebaseOffer(got, ['lakebase']).state, 'denied');
});
