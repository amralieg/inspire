const test = require('node:test');
const assert = require('node:assert/strict');
const LE = require('../lib/lakebaseEnforce');
const { makeApp, listen } = require('./support/implementApp');

// REQ-1283 (ISS-C85-01): a non-admin who holds ALL PRIVILEGES was shown Permission Required, and GET /api/inspire/implement/lakebase answered 403,
// because the Unity Catalog table read refused for a missing OAuth scope of the App's sign-in. That says nothing about the person's grants.
const SCOPE = { ok: false, status: 403, data: { error_code: 'PERMISSION_DENIED', message: 'Provided OAuth token does not have required scopes: catalog.tables:read' } };
const GRANT = { ok: false, status: 403, data: { error_code: 'PERMISSION_DENIED', message: 'User does not have SELECT on Table main.s.orders.' } };
const NAME = 'main.s.orders';

async function route(readable, extra) {
  const made = makeApp({ forwardedToken: 'person-tok', forwardedEmail: 'person@example.com', readableTables: { tok: readable, 'person-tok': readable }, spacesOk: true, ...extra });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/lakebase?tables=${encodeURIComponent(NAME)}`);
    return { status: resp.status, body: await resp.json().catch(() => ({})) };
  } finally {
    await srv.close();
  }
}

test('REQ-1283: a scope refusal on the table read is not a denial (route answers 200, no payload)', async () => {
  const got = await route([NAME], { tableScopeRefused: true });
  assert.equal(got.status, 200, JSON.stringify(got.body));
  assert.equal(got.body.permissions, undefined);
});

test('REQ-1283: a scope refusal reaches the enforcement read as unreadable, never denied', async () => {
  const out = await LE.tablesEnforcement([NAME], async () => SCOPE);
  assert.notEqual(out[NAME].denied, true);
  assert.equal(out[NAME].enforced, false);
});

test('REQ-1283 must-keep: a refusal naming a missing grant is still denied (route 403 with payload)', async () => {
  const out = await LE.tablesEnforcement([NAME], async () => GRANT);
  assert.equal(out[NAME].denied, true);
  const got = await route([], { tableScopeRefused: false });
  assert.equal(got.status, 403, JSON.stringify(got.body));
  assert.ok(got.body.permissions.length > 0);
});
