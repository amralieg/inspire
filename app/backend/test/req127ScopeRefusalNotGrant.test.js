const test = require('node:test');
const assert = require('node:assert/strict');
const PM_ERROR = require('../lib/permissionError');

const SCOPE = '[PERMISSION_DENIED] Provided OAuth token does not have required scopes: sql';
const GRANT = "[PERMISSION_DENIED] User does not have SELECT on Table 'main.s.orders'.";

function sent(message, person) {
  const out = {};
  const res = { req: { headers: { 'x-forwarded-email': person }, policyKey: 'GET /api/inspire/implement/columns' }, status(code) { out.status = code; return this; }, json(body) { out.body = body; return this; } };
  PM_ERROR.sendFailure(res, 500, message);
  return out;
}

test('REQ-127 (REQ-131): a refusal for a missing OAuth scope is not an access denial, so no person is told to ask for a grant', () => {
  const got = sent(SCOPE, 'person@example.com');
  assert.equal(got.status, 500);
  assert.equal(got.body.permissions, undefined);
  assert.equal(PM_ERROR.failureStatus({ message: SCOPE, http_status: 403 }), 500);
});

test('REQ-127 (REQ-131) must-keep: a refusal naming a missing grant is a 403 whose Permission Required names the signed-in person', () => {
  const got = sent(GRANT, 'person@example.com');
  assert.equal(got.status, 403);
  assert.equal(got.body.permissions[0].principal, 'person@example.com');
});
