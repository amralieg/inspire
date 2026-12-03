'use strict';
// c32_stab2 (REQ-762 priority 2): wizard routes answer inside the 60 s Apps proxy budget.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

test('RC7W-W1a-01: labels/progress answers in under 2 s while the App token refresh takes 90 s', async () => {
  S.reset({ managers: ['l@example.com'] });
  S.state.oidcExpiresIn = 60; // inside the 2 min skew, so every request wants a refresh, yet the token is still valid
  const url = '/api/inspire/labels/progress?session_id=5001';
  const first = await S.request('GET', url, { person: 'l@example.com' });
  assert.equal(first.status, 200, first.text);
  S.state.holdFetch = (u) => u.pathname === '/oidc/v1/token'; // the token fetch now never answers
  const t0 = Date.now();
  const second = await S.request('GET', url, { person: 'l@example.com' });
  S.state.holdFetch = null;
  assert.equal(second.status, 200, second.text);
  assert.ok(Date.now() - t0 < 2000, `answered in ${Date.now() - t0} ms`);
});

test('RC7W-W1a-07: the launch read, write, app-access and model checks run side by side, not one after another', async () => {
  S.reset({ managers: ['l@example.com'], notebookPresent: true });
  S.state.fetchDelayMs = 300;
  const params = { '00_business_name': 'Acme', '01_uc_metadata': 'main', '02_inspire_database': S.APP_DB, '14_session_id': '7300', '15_operation': 'Discover Use Cases' };
  const t0 = Date.now();
  const r = await S.request('POST', '/api/run', { person: 'l@example.com', body: { params } });
  S.state.fetchDelayMs = 0;
  assert.equal(r.status, 200, r.text.slice(0, 300));
  // the checks end where the notebook publish starts: its first call is the first workspace/get-status
  const end = S.state.calls.findIndex((c) => c.path === '/api/2.0/workspace/get-status');
  const checks = S.state.calls.slice(0, end).filter((c) => c.category === 'action');
  const took = S.state.calls[end].at - t0;
  assert.ok(checks.length >= 6, `${checks.length} check calls`);
  assert.ok(took < checks.length * 300 * 0.7, `${checks.length} delayed check calls took ${took} ms; one after another would be ${checks.length * 300} ms`);
});
