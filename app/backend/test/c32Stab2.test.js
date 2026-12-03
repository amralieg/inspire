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
