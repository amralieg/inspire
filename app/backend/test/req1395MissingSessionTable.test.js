// REQ-1395 (C89-MISSINGTABLE-500): a fresh database has no __inspire_session yet. The creator's reads of run-figures and value/answers read that as "no scope"
// (200, empty), never a 500 TABLE_OR_VIEW_NOT_FOUND; a person who did not launch the session still gets 403 and a different scope-read failure stays a 500.
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const missingSessionTable = () => {
  const base = global.fetch;
  global.fetch = async (url, opts = {}) => {
    let statement = '';
    try { statement = String(JSON.parse(opts.body).statement || ''); } catch { statement = ''; }
    if (/^\s*SELECT session_id, catalogs, schemas_str, tables_str FROM/.test(statement) && /LIMIT 1/.test(statement)) {
      return W.answer({ statement_id: 's1', status: { state: 'FAILED', error: { message: '[TABLE_OR_VIEW_NOT_FOUND] The table or view `__inspire_session` cannot be found.' } } });
    }
    return base(url, opts);
  };
  return () => { global.fetch = base; };
};

let sid = 9600;
for (const route of ['/api/inspire/run-figures', '/api/inspire/value/answers']) {
  const url = (id) => `${route}?${W.DB}&session_id=${id}${route.endsWith('answers') ? '&use_case_id=N01-U01' : ''}`;
  test(`REQ-1395 ${route}: the launcher reads a fresh session with no __inspire_session as 200, no scope`, async () => {
    const id = sid++;
    await W.seed({ sessionLaunchers: { [id]: W.LAUNCHER } });
    const restore = missingSessionTable();
    let got;
    try { got = await S.request('GET', url(id), { person: W.LAUNCHER }); } finally { restore(); }
    assert.equal(got.status, 200, got.text.slice(0, 300));
    assert.doesNotMatch(got.text, /TABLE_OR_VIEW_NOT_FOUND/);
  });
  test(`REQ-1395 ${route}: a person who did not launch the session is still refused`, async () => {
    const id = sid++;
    await W.seed({ sessionLaunchers: { [id]: W.LAUNCHER } });
    const restore = missingSessionTable();
    let got;
    try { got = await S.request('GET', url(id), { person: W.COLLEAGUE }); } finally { restore(); }
    assert.notEqual(got.status, 200, got.text.slice(0, 300));
    assert.ok(got.status === 403 || got.status === 404, `status ${got.status}`);
  });
}
