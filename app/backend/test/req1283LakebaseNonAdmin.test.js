const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

// REQ-1283 (ISS-C85-01): a non-admin who holds the grants must not see Permission Required, and GET /api/inspire/implement/lakebase
// must answer 200 even when Unity Catalog refuses the App's OAuth scope. A person without the grant still gets 403 + payload.
async function lakebase(readable, extra = {}) {
  const made = makeApp({ forwardedToken: 'person-tok', forwardedEmail: 'person@example.com', readableTables: { tok: readable, 'person-tok': readable }, spacesOk: true, ...extra });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/lakebase?tables=${encodeURIComponent('main.s.orders')}`);
    return { status: resp.status, body: await resp.json().catch(() => ({})) };
  } finally {
    await srv.close();
  }
}

test('REQ-1283: a granted non-admin gets 200 with no Permission Required when the OAuth scope is refused', async () => {
  const got = await lakebase(['main.s.orders'], { tableScopeRefused: true });
  assert.equal(got.status, 200, JSON.stringify(got.body));
  assert.equal(got.body.permissions, undefined);
});

test('REQ-1283: a granted non-admin gets 200 on the plain read', async () => {
  const got = await lakebase(['main.s.orders']);
  assert.equal(got.status, 200, JSON.stringify(got.body));
});

test('REQ-1283: a person without the grant still gets 403 with the Permission Required payload', async () => {
  const got = await lakebase([], { tableScopeRefused: false });
  assert.equal(got.status, 403, JSON.stringify(got.body));
  assert.ok(got.body.permissions.length > 0);
});
