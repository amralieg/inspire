// c35 (REQ-579): Review's Accept sends no params (only where + session_id); the accept launch must still carry the session's business name.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const PERSON = 'l@example.com';
const launches = () => Object.values(S.state.runJobs).map((job) => job.tasks.find((t) => t.notebook_task).notebook_task.base_parameters);

test('REQ-579: match/accept with the body Review sends (no params) launches with the session business name', async () => {
  S.reset({ notebookPresent: true, knownSessions: ['1001'], ledgerSessions: ['1001'], sessionLaunchers: { 1001: PERSON }, sessionBusiness: { 1001: 'Example Co' } });
  const got = await S.request('POST', '/api/inspire/match/accept', { person: PERSON, body: { inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE, session_id: '1001' } });
  assert.equal(got.status, 200, got.text);
  const sent = launches();
  assert.equal(sent.length, 1);
  assert.equal(sent[0]['19_match_phase'], 'accept');
  assert.equal(sent[0]['00_business_name'], 'Example Co');
});
