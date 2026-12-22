const test = require('node:test');
const assert = require('node:assert/strict');
const { tokenFor } = require('../server');

const SP = 'sp-token';
const app = { production: true, serviceToken: '', spCredentials: true, spTokenFresh: true, spTokenCached: SP };
const asPerson = (email, token) => ({ headers: { 'x-forwarded-email': email, 'x-forwarded-access-token': token } });

const plantedPersonFirst = (req, a) => req.headers['x-forwarded-access-token'] || a.spTokenCached;

test('D-RUNAS-4B must-fail: a resolver that prefers the person token is caught', () => {
  const tokens = [asPerson('a@example.com', 'tok-a'), asPerson('b@example.com', 'tok-b')].map((r) => plantedPersonFirst(r, app));
  assert.notDeepEqual(tokens, [SP, SP]);
});

test('D-RUNAS-4B must-keep: any App user who starts a run is served with the one App service principal token', () => {
  const tokens = [asPerson('installer@example.com', 'tok-i'), asPerson('other@example.com', 'tok-o'), { headers: {} }].map((r) => tokenFor(r, app));
  assert.deepEqual(tokens, [SP, SP, SP]);
});
