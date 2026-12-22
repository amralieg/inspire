// REQ-1293 REQ-1395 REQ-1417 REQ-1437 REQ-1410: on a fresh install the launch ledger and session table do not exist yet; the session check answers, never throws.
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const asLauncher = () => {
  S.state.person = W.LAUNCHER;
  return { headers: { 'x-forwarded-email': W.LAUNCHER, 'x-forwarded-access-token': S.PERSON_TOKEN }, dbHost: 'https://workspace.example.com',
    query: { inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE }, body: {} };
};

const MISSING = [
  '[TABLE_OR_VIEW_NOT_FOUND] The table or view `main`.`inspire`.`__inspire_launch` cannot be found.',
  '[SCHEMA_NOT_FOUND] The schema `main`.`inspire` cannot be found.',
  '[NO_SUCH_CATALOG_EXCEPTION] Catalog \'main\' was not found.',
  'Table or view not found: main.inspire.__inspire_launch',
];

for (const message of MISSING) {
  test(`fresh install: a missing launch ledger does not throw from the session check (${message.slice(0, 40)})`, async () => {
    await W.seed();
    W.world.launchReadError = message;
    const { sessionHidden } = require('../server');
    try {
      const got = await sessionHidden(asLauncher(), W.OPEN);
      assert.ok(got === null || got.status === 403, JSON.stringify(got));
    } finally {
      W.world.launchReadError = null;
    }
  });
}

test('fresh install: one missing-object check recognises every wording and still refuses a warehouse failure', () => {
  const { isMissingTableError } = require('../lib/inspireFeedback');
  for (const m of MISSING) assert.equal(isMissingTableError(new Error(m)), true, m);
  assert.equal(isMissingTableError(new Error('The SQL warehouse was not found')), false);
  assert.equal(isMissingTableError(new Error('[INSUFFICIENT_PERMISSIONS] User does not have SELECT on Table')), false);
});
