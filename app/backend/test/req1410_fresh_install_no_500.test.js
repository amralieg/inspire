// REQ-1410: a fresh install has no __inspire_session table when the first Discover launch is read. GET run-figures and value/answers answer 200
// (empty) for the launcher, never a 500 TABLE_OR_VIEW_NOT_FOUND; any other scope read failure stays a 500 (must-keep).
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const UC = '&use_case_id=N01-U01';
const failScopeRead = (message) => {
  const base = global.fetch;
  global.fetch = async (url, opts = {}) => {
    let statement = '';
    try { statement = String(JSON.parse(opts.body).statement || ''); } catch { statement = ''; }
    if (/^\s*SELECT session_id, catalogs, schemas_str, tables_str FROM/.test(statement) && /LIMIT 1/.test(statement)) {
      return W.answer({ statement_id: 's1', status: { state: 'FAILED', error: { message } } });
    }
    return base(url, opts);
  };
  return () => { global.fetch = base; };
};

let sid = 9400;
for (const route of ['/api/inspire/run-figures', '/api/inspire/value/answers']) {
  const url = (id) => `${route}?${W.DB}&session_id=${id}${route.endsWith('answers') ? UC : ''}`;
  test(`REQ-1410 ${route}: missing __inspire_session table answers 200 for the launcher`, async () => {
    const id = sid++;
    await W.seed({ sessionLaunchers: { [id]: W.LAUNCHER } });
    const restore = failScopeRead('[TABLE_OR_VIEW_NOT_FOUND] The table or view `__inspire_session` cannot be found.');
    let got;
    try { got = await S.request('GET', url(id), { person: W.LAUNCHER }); } finally { restore(); }
    assert.equal(got.status, 200, got.text.slice(0, 300));
    assert.doesNotMatch(got.text, /TABLE_OR_VIEW_NOT_FOUND/);
  });
  test(`REQ-1410 ${route}: any other scope read error stays a 500`, async () => {
    const id = sid++;
    await W.seed({ sessionLaunchers: { [id]: W.LAUNCHER } });
    const restore = failScopeRead('[INTERNAL_ERROR] scope read exploded');
    let got;
    try { got = await S.request('GET', url(id), { person: W.LAUNCHER }); } finally { restore(); }
    assert.equal(got.status, 500, got.text.slice(0, 300));
  });
}
