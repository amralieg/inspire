// D-RUNAS-4B (Amr): on a schema-mode install every run uses one identity, whoever starts it, so any App user can start a run.
const test = require('node:test');
const assert = require('node:assert/strict');
const { tokenFor } = require('../server');

const SP = 'sp-token';
const APP = { production: true, serviceToken: '', spCredentials: true, spTokenFresh: true, spTokenCached: SP };
const starter = (person) => ({ headers: { 'x-forwarded-access-token': `${person}-token`, 'x-forwarded-email': person } });
const identities = (resolve) => [...new Set(['installer@example.com', 'other@example.com', 'third@example.com'].map((p) => resolve(starter(p), APP)))];

test('D-RUNAS-4B: the installer and any other App user start a run with the same App identity', () => {
  assert.deepEqual(identities(tokenFor), [SP]);
});

test('D-RUNAS-4B must-fail: a resolver that runs as whoever clicks is caught', () => {
  const perPerson = (req) => req.headers['x-forwarded-access-token'];
  assert.equal(identities(perPerson).length, 3);
  assert.notDeepEqual(identities(perPerson), [SP]);
});
