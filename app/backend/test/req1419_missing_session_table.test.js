// REQ-1419 (follow-ups of REQ-1410): a missing __inspire_session table is "no session" only when the App's own read says so, and a person who is not
// the launcher still gets 403 when another person's launch record exists. A person's own "not found" never means no session.
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const MISSING = '[TABLE_OR_VIEW_NOT_FOUND] The table or view `__inspire_session` cannot be found.';
const scopeReads = (messages) => {
  const base = global.fetch;
  const left = [...messages];
  global.fetch = async (url, opts = {}) => {
    let statement = '';
    try { statement = String(JSON.parse(opts.body).statement || ''); } catch { statement = ''; }
    if (/^\s*SELECT session_id, catalogs, schemas_str, tables_str FROM/.test(statement) && /LIMIT 1/.test(statement) && left.length) {
      const message = left.shift();
      if (message) return W.answer({ statement_id: 's1', status: { state: 'FAILED', error: { message } } });
    }
    return base(url, opts);
  };
  return () => { global.fetch = base; };
};
let sid = 9500;
for (const route of ['/api/inspire/run-figures', '/api/inspire/value/answers']) {
  const call = (id) => S.request('GET', `${route}?${W.DB}&session_id=${id}${route.endsWith('answers') ? '&use_case_id=N01-U01' : ''}`, { person: W.READER });
  test(`REQ-1419 ${route}: a non-launcher gets 403 on a missing session table when another person launched the session`, async () => {
    const id = sid++;
    await W.seed({ sessionLaunchers: { [id]: W.LAUNCHER } });
    const restore = scopeReads([MISSING, MISSING]);
    let got;
    try { got = await call(id); } finally { restore(); }
    assert.equal(got.status, 403, got.text.slice(0, 300));
  });
  test(`REQ-1419 ${route}: the App read refused and the person read saying not found is not "no session" (403)`, async () => {
    const id = sid++;
    await W.seed({ sessionLaunchers: {} });
    const restore = scopeReads(['[INSUFFICIENT_PERMISSIONS] scope read refused', MISSING]);
    let got;
    try { got = await call(id); } finally { restore(); }
    assert.equal(got.status, 403, got.text.slice(0, 300));
  });
  test(`REQ-1419 ${route} (must-keep): the App read saying missing with no launch record at all answers 200`, async () => {
    const id = sid++;
    await W.seed({ sessionLaunchers: {} });
    const restore = scopeReads([MISSING]);
    let got;
    try { got = await call(id); } finally { restore(); }
    assert.equal(got.status, 200, got.text.slice(0, 300));
  });
}
