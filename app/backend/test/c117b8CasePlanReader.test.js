// REQ-1533: POST /api/inspire/value/case-plan (and the other value planning POSTs) answered 403 to a workspace person who did not launch the run and can read
// the table they picked, because the one session check asked for every table of the run's wider scope. These routes read only the picked table, as the
// person (SEC-08: the tables a route really reads are checked in place of the session scope). Must keep: a picked table the person cannot read is 403.
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const WIDE = '7001'; // scope: one table the reader can read, one they cannot
const PUBLIC = 'main.s.public';
const body = (table) => ({ inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE, session_id: WIDE, use_case_id: 'N01-U01', table });
const seed = () => W.seed({ sessionLaunchers: { [WIDE]: W.LAUNCHER } }).then(() => { W.world.extraScope = { [WIDE]: { business_name: 'WideCo', tables_str: `${PUBLIC},${W.TABLE}` } }; });
const ROUTES = ['/api/inspire/value/case-plan', '/api/inspire/value/scope', '/api/inspire/value/filter', '/api/inspire/value/estimate'];

for (const route of ROUTES) {
  test(`REQ-1533 ${route}: a reader of the picked table who did not launch the run is not refused 403 for the rest of the scope`, async () => {
    await seed();
    const got = await S.request('POST', route, { person: W.READER, body: body(PUBLIC) });
    assert.notEqual(got.status, 403, `a reader of the picked table must not be refused: ${got.text.slice(0, 300)}`);
  });
  test(`REQ-1533 ${route}: a readable table that is NOT in the run's scope is no way into the session: 403`, async () => {
    await seed();
    const got = await S.request('POST', route, { person: W.READER, body: body('main.s.elsewhere') });
    assert.equal(got.status, 403, got.text.slice(0, 300));
    assert.equal(got.data && got.data.request, 'person');
  });
  test(`REQ-1533 ${route}: a picked table named by the run's schema scope (any case) is in scope`, async () => {
    await seed();
    W.world.extraScope = { [WIDE]: { business_name: 'WideCo', schemas_str: 'Main.S', tables_str: W.TABLE } };
    const got = await S.request('POST', route, { person: W.READER, body: body('main.s.elsewhere') });
    assert.notEqual(got.status, 403, got.text.slice(0, 300));
  });
  test(`REQ-1533 ${route}: a picked table the person cannot read stays 403 with a Request for Access`, async () => {
    await seed();
    const got = await S.request('POST', route, { person: W.READER, body: body(W.TABLE) });
    assert.equal(got.status, 403, got.text.slice(0, 300));
    assert.equal(got.data && got.data.request, 'person');
  });
}
