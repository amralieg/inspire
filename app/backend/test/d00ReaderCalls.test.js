// d00_5 (RC7W-W2-03, RC7W-W5-06): a person who does not own a run is not refused by the policy on the calls the wizard and Review make for any signed-in person.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const READER = 'reader@example.com';
const OWNER = 'owner@example.com';
const params = { '00_business_name': 'Acme', '02_inspire_database': S.APP_DB, '14_session_id': '7501', '01_uc_metadata': 'samples.bakehouse.sales_transactions' };

test('reader of a run: run/check answers 200 for the wizard', async () => {
  S.reset({ notebookPresent: true, launchers: { 7501: OWNER }, sessionLaunchers: { 7501: OWNER } });
  const got = await S.request('POST', '/api/run/check', { person: READER, body: { params } });
  assert.equal(got.status, 200, got.text.slice(0, 300));
});

test('reader of a run: value/answers read answers 200', async () => {
  S.reset({ notebookPresent: true, launchers: { 7501: OWNER }, sessionLaunchers: { 7501: OWNER } });
  const q = new URLSearchParams({ inspire_database: S.APP_DB, warehouse_id: 'wh1', session_id: '7501' });
  const got = await S.request('GET', `/api/inspire/value/answers?${q}`, { person: READER });
  assert.equal(got.status, 200, got.text.slice(0, 300));
});

test('session row: mayEdit false for a reader, true for the launcher (RC7W-W2-03)', async () => {
  S.reset({ notebookPresent: true, launchers: { 7501: OWNER }, sessionLaunchers: { 7501: OWNER },
    sessionList: [{ session_id: '7501', business_name: 'Acme', completed_percent: 100, create_at: '2026-11-01', business_runs: 1, business_rank: 1 }] });
  const q = new URLSearchParams({ inspire_database: S.APP_DB, warehouse_id: 'wh1', all: '1' });
  const mayEdit = async (person) => {
    const got = await S.request('GET', `/api/inspire/sessions?${q}`, { person });
    assert.equal(got.status, 200, got.text.slice(0, 300));
    const row = JSON.parse(got.text).sessions.find((s) => String(s.session_id) === '7501');
    assert.ok(row, 'session 7501 listed');
    return row.mayEdit;
  };
  assert.equal(await mayEdit(READER), false);
  assert.equal(await mayEdit(OWNER), true);
});

// C74-REVIEW-PUT-ONLOAD: the single session read (Monitor) answers mayEdit like the list, so a page that saves with no click asks the row.
test('single session read: mayEdit false for a reader, true for the launcher (C74-REVIEW-PUT-ONLOAD)', async () => {
  S.reset({ notebookPresent: true, launchers: { 7501: OWNER }, sessionLaunchers: { 7501: OWNER },
    sessionList: [{ session_id: '7501', business_name: 'Acme', completed_percent: 100, create_at: '2026-11-01', business_runs: 1, business_rank: 1 }] });
  S.state.sqlHook = (sql) => (/SELECT session_id, processing_status, completed_percent/.test(sql) && /session_id = 7501/.test(sql)
    ? S.sqlResult(['session_id', 'processing_status', 'completed_percent', 'business_name'], [['7501', 'ready', '100', 'Acme']]) : null);
  const q = new URLSearchParams({ inspire_database: S.APP_DB, warehouse_id: 'wh1', session_id: '7501' });
  const one = async (person) => {
    const got = await S.request('GET', `/api/inspire/session?${q}`, { person });
    return got.status === 200 ? JSON.parse(got.text).session?.mayEdit : `status ${got.status}: ${got.text.slice(0, 120)}`;
  };
  assert.equal(await one(OWNER), true);
  assert.notEqual(await one(READER), true);
});
