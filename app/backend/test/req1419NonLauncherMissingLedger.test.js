const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const MISSING = [
  '[TABLE_OR_VIEW_NOT_FOUND] The table or view `main`.`inspire`.`__inspire_launch` cannot be found.',
  '[SCHEMA_NOT_FOUND] The schema `main`.`inspire` cannot be found.',
  'Table or view not found: main.inspire.__inspire_launch',
];

const asPerson = (email) => {
  S.state.person = email;
  return { headers: { 'x-forwarded-email': email, 'x-forwarded-access-token': S.PERSON_TOKEN }, dbHost: 'https://workspace.example.com',
    query: { inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE }, body: {} };
};

for (const message of MISSING) {
  test(`REQ-1419: a non-launcher gets 403 on a session whose launch ledger is missing (${message.slice(0, 32)})`, async () => {
    await W.seed();
    W.world.launchReadError = message;
    const { sessionHidden } = require('../server');
    try {
      const got = await sessionHidden(asPerson(W.READER), W.SECRET);
      assert.ok(got && got.status === 403, JSON.stringify(got));
    } finally {
      W.world.launchReadError = null;
    }
  });
}

test('REQ-1419: a non-launcher who can read the scope still sees it when the ledger is missing (must-keep)', async () => {
  await W.seed();
  W.world.launchReadError = MISSING[0];
  const { sessionHidden } = require('../server');
  try {
    assert.equal(await sessionHidden(asPerson(W.COLLEAGUE), W.SECRET), null);
  } finally {
    W.world.launchReadError = null;
  }
});

test('REQ-1419: with a readable ledger the launcher still sees the session (must-keep)', async () => {
  await W.seed();
  const { sessionHidden } = require('../server');
  assert.equal(await sessionHidden(asPerson(W.LAUNCHER), W.OPEN), null);
});
