const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');

// REQ-479 (Amr): "Send this to a user x3": a recipient named twice (by name or by object, any case) is named once in the share warning.
const TABLE = 'main.inspire.churn_out';
const row = (level, privilege, principal) => ({ level, privilege, principal, mine: 'true' });
const ACCESS = [row('catalog', 'USE_CATALOG', 'inspire-sp'), row('schema', 'USE_SCHEMA', 'inspire-sp')];

test('REQ-479: a recipient named three ways gets one warning', () => {
  assert.equal(I.shareWarnings(TABLE, ACCESS, ['bob@x', 'bob@x', { name: 'BOB@x' }]).length, 1);
});
test('REQ-479: two different recipients still get one warning each', () => {
  assert.equal(I.shareWarnings(TABLE, ACCESS, ['bob@x', 'amy@x']).length, 2);
});
test('REQ-479: a recipient who already holds the access gets no warning (message only when a gap remains)', () => {
  const holds = [...ACCESS, row('table', 'SELECT', 'bob@x'), row('catalog', 'USE_CATALOG', 'bob@x'), row('schema', 'USE_SCHEMA', 'bob@x')];
  assert.equal(I.shareWarnings(TABLE, holds, ['bob@x']).length, 0);
});
