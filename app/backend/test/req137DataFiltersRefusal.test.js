const test = require('node:test');
const assert = require('node:assert/strict');
const PE = require('../lib/permissionError');

const MESSAGES = [
  "UNAUTHORIZED_ACCESS: User does not have SELECT on Table 'main.sales.orders'.",
  "Permission denied reading on table main.sales.orders",
  "UNAUTHORIZED_ACCESS: cannot read on table main.sales.orders",
];

for (const message of MESSAGES) {
  test(`REQ-137: a Data Filters refusal "${message.slice(0, 40)}" is a 403 that carries GRANT statements`, () => {
    assert.equal(PE.accessDenied(message), true);
    const body = PE.failureBody({ req: { headers: {} } }, message);
    const permission = PE.permissionFor(message, 'person@example.com');
    assert.ok(permission && permission.statements.some((s) => /GRANT .*main\.sales\.orders|GRANT SELECT ON TABLE/.test(s)), JSON.stringify(permission));
    assert.equal(typeof body.error, 'string');
  });
}

test('REQ-137: an unrelated failure stays a plain error', () => {
  assert.equal(PE.accessDenied('Connection reset by peer'), false);
});
