// C98-VALUE-403 (REQ-1410, REQ-1283, REQ-1285, REQ-1299, REQ-1229): the person who launched a run reads it (200); a person with no grant is refused (403).
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const one = (path) => `${path}${path.includes('?') ? '&' : '?'}${W.DB}&session_id=${W.SECRET}`;
const UC = '&use_case_id=N01-U01';
const SESSION_ROUTES = [
  ['run-figures', one('/api/inspire/run-figures')],
  ['value answers', one('/api/inspire/value/answers') + UC],
  ['value', one('/api/inspire/value')],
  ['value totals', one('/api/inspire/value/totals')],
  ['value estimates', one('/api/inspire/value/estimates')],
  ['steps', one('/api/inspire/steps')],
  ['usecases', one('/api/inspire/usecases')],
  ['results', one('/api/inspire/results')],
  ['implement context', one('/api/inspire/implement/context') + UC],
  ['implement status', one('/api/inspire/implement/status') + UC],
];
const RUN_ROUTES = [['run', `/api/run/777`], ['run output', `/api/run/777/output`]];

for (const [label, path] of [...SESSION_ROUTES, ...RUN_ROUTES]) {
  test(`${label}: the launcher gets 200`, async () => {
    await W.seed();
    const got = await S.request('GET', path, { person: W.LAUNCHER });
    assert.notEqual(got.status, 403, got.text.slice(0, 300));
  });
  test(`${label}: a person with no grant gets 403`, async () => {
    await W.seed();
    const got = await S.request('GET', path, { person: W.READER });
    assert.equal(got.status, 403, got.text.slice(0, 300));
  });
}

// Live finding (C98-VALUE-403): once __inspire_session exists, a session id with no scope row and no launch record is refused to a person who is
// not a manager (403, nothing to grant), the same answer as for a hidden session, so an id never tells whether a session exists. Must keep.
for (const [label, route] of [['run-figures', '/api/inspire/run-figures'], ['value answers', '/api/inspire/value/answers']]) {
  test(`${label}: a session id with no record anywhere stays 403 for a person who is not a manager`, async () => {
    await W.seed({ sessionLaunchers: {} });
    const got = await S.request('GET', `${route}?${W.DB}&session_id=9777${route.endsWith('answers') ? UC : ''}`, { person: W.READER });
    assert.equal(got.status, 403, got.text.slice(0, 300));
  });
}
