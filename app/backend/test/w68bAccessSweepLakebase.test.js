const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

// REQ-313: the Lakebase read (the Review offer's table check) is part of the Permission Required sweep:
// a table the person cannot read answers 403 with the Permission Required payload, not a quiet "could not read" line.
const PERSON = 'person-tok';
const PERSON_EMAIL = 'amr@example.com';

async function lakebase(readable, extra = {}) {
  const made = makeApp({ forwardedToken: PERSON, forwardedEmail: PERSON_EMAIL, readableTables: { tok: readable, [PERSON]: readable }, spacesOk: true, ...extra });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/lakebase?tables=${encodeURIComponent('main.s.orders')}`);
    return { status: resp.status, body: await resp.json().catch(() => ({})) };
  } finally {
    await srv.close();
  }
}

test('Lakebase: a table the person cannot read answers 403 with the Permission Required payload (REQ-313)', async () => {
  const got = await lakebase([]);
  assert.equal(got.status, 403, JSON.stringify(got.body));
  assert.ok(Array.isArray(got.body.permissions) && got.body.permissions.length > 0, 'no payload');
});

test('Lakebase: a readable table keeps answering the offer with no payload (must-keep)', async () => {
  const got = await lakebase(['main.s.orders']);
  assert.equal(got.status, 200, JSON.stringify(got.body));
  assert.equal(got.body.permissions, undefined);
});

// ISS-C85-01: a non-admin who holds the grants was shown Permission Required because the Unity Catalog read answered 403 for a missing OAuth
// scope of the App's sign-in. That refusal says nothing about the person's grants, so it is not a Permission Required (must-fail on the old code).
test('Lakebase: a 403 for a missing OAuth scope is not a Permission Required (ISS-C85-01)', async () => {
  const got = await lakebase(['main.s.orders'], { tableScopeRefused: true });
  assert.equal(got.status, 200, JSON.stringify(got.body));
  assert.equal(got.body.permissions, undefined);
});

test('Lakebase: a person without the grant still gets Permission Required when no scope is named (must-keep)', async () => {
  const got = await lakebase([], { tableScopeRefused: false });
  assert.equal(got.status, 403, JSON.stringify(got.body));
  assert.ok(got.body.permissions.length > 0);
});
