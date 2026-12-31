const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01';
const SCOPE = '[PERMISSION_DENIED] Provided OAuth token does not have required scopes: sql';
const GRANT = "[PERMISSION_DENIED] User does not have SELECT on Table 'main.s.orders'.";

async function columns(message) {
  const made = makeApp({ sqlErrors: { 'information_schema.tables': message } });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/columns?${Q}&table=main.s.orders`, { headers: { 'x-forwarded-email': 'owner@example.com' } });
    return { status: resp.status, body: await resp.json() };
  } finally {
    srv.close?.();
  }
}

test('REQ-1283: a scope refusal on the table type read is not a Permission Required', async () => {
  const got = await columns(SCOPE);
  assert.notEqual(got.status, 403, JSON.stringify(got.body));
  assert.equal(got.body.permissions, undefined);
});

test('REQ-1283 must-keep: a refusal naming a missing grant on the table type read is still a 403 with the payload', async () => {
  const got = await columns(GRANT);
  assert.equal(got.status, 403, JSON.stringify(got.body));
  assert.ok(got.body.permissions.length > 0);
});
