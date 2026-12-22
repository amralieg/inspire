const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { makeApp, listen } = require('./support/implementApp');

const PERSON = 'person-token';
const PERSON_EMAIL = 'person@example.com';
const TABLE = 'main.s.orders';
const DENIED = "[INSUFFICIENT_PERMISSIONS] Insufficient privileges:\nUser does not have SELECT on Table 'main.s.orders'.";

async function optionalReadCase(makeServer) {
  const srv = await listen(await makeServer());
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/columns?table=${encodeURIComponent(TABLE)}&warehouse_id=wh1`);
    const body = await resp.json();
    assert.equal(resp.status, 200, 'a refused optional read never blocks the journey (D-OPTREAD)');
    assert.equal(body.permissions, undefined, 'a refused optional read never opens the dialog');
  } finally {
    await srv.close();
  }
}

test('D-OPTREAD must-keep: the real columns route answers 200 with no dialog when the tag read is refused', async () => {
  await optionalReadCase(() => makeApp({ forwardedToken: PERSON, forwardedEmail: PERSON_EMAIL, tagsError: DENIED }).app);
});

test('D-OPTREAD must-fail: a route that raises the Permission Required dialog on an optional read is caught', async () => {
  await assert.rejects(optionalReadCase(() => {
    const stub = express();
    stub.get('/api/inspire/implement/columns', (req, res) => res.status(403).json({ permissions: { required: [TABLE] } }));
    return stub;
  }));
});
