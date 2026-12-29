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

const { TAGS_UNREAD_NOTE } = require('../../frontend/src/lib/personalColumns.js');

async function columnsAnswer(state) {
  const srv = await listen(makeApp({ forwardedToken: PERSON, forwardedEmail: PERSON_EMAIL, ...state }).app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/columns?table=${encodeURIComponent(TABLE)}&warehouse_id=wh1`);
    return { status: resp.status, body: await resp.json() };
  } finally {
    await srv.close();
  }
}

test('D-OPTREAD: a refused tag read answers with the note that says the name rule was used', async () => {
  const { status, body } = await columnsAnswer({ tagsError: DENIED });
  assert.equal(status, 200);
  assert.ok(TAGS_UNREAD_NOTE.length > 0);
  assert.equal(body.tags_note, TAGS_UNREAD_NOTE);
  const { body: clean } = await columnsAnswer({});
  assert.equal(clean.tags_read, true);
  assert.equal('tags_note' in clean, false, 'must-exclude: a tag read that succeeds carries no note');
});

test('D-OPTREAD: a refused required read always opens the dialog, even when the optional tag read is refused too', async () => {
  const { status, body } = await columnsAnswer({ tagsError: DENIED, sqlErrors: { 'information_schema.columns': DENIED } });
  assert.equal(status, 403);
  assert.ok(Array.isArray(body.permissions) && body.permissions.length > 0, 'the Permission Required payload is present');
  assert.equal(body.tags_note, undefined);
});
