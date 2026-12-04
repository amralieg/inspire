// d02_9: a person viewing a run they do not own gets no 4xx console errors (C36-W3-03, RC7W-W1a-13, C36-W11-04).
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const READER = 'reader@example.com';
const OWNER = 'owner@example.com';
const Q = `inspire_database=${S.APP_DB}&warehouse_id=wh1&session_id=7601&use_case_id=N01-U01`;
const params = { '00_business_name': 'Acme', '02_inspire_database': S.APP_DB, '14_session_id': '7601', '01_uc_metadata': 'samples.bakehouse.sales_transactions' };
const world = () => S.reset({ notebookPresent: true, launchers: { 7601: OWNER }, sessionLaunchers: { 7601: OWNER } });

test('C36-W3-03: app-reads for a viewer who does not own the run answers 200 with no reads', async () => {
  world();
  const got = await S.request('POST', `/api/inspire/implement/app-reads?${Q}`, { person: READER, body: {} });
  assert.equal(got.status, 200, got.text.slice(0, 300));
  assert.deepEqual(got.data.tables || [], []);
});

test('RC7W-W1a-13: run/check refused by policy never answers the "cannot read any table" result', async () => {
  world();
  const got = await S.request('POST', '/api/run/check', { person: READER, body: { params } });
  assert.doesNotMatch(got.text, /cannot read any table/i, got.text.slice(0, 300));
  assert.notEqual(got.status, 403, got.text.slice(0, 300));
});

test('C36-W11-04: access-request/check with the Try again body answers 200', async () => {
  world();
  for (const objects of [[{ type: 'TABLE', full_name: 'main.s.orders' }], []]) {
    const got = await S.request('POST', '/api/access-request/check', { person: READER, body: { objects } });
    assert.equal(got.status, 200, got.text.slice(0, 300));
  }
});
