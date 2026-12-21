// REQ-1419 (follow-ups of REQ-1410): a non-launcher gets 403 on a missing scope table; an unprobed session is never shown.
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());
const UC = '&use_case_id=N01-U01';
const MISSING = '[TABLE_OR_VIEW_NOT_FOUND] The table or view `__inspire_session` cannot be found.';
let nextSid = 19100;
const scopeReadFailing = (failures, message = '[INSUFFICIENT_PERMISSIONS] scope read refused') => {
  const base = global.fetch;
  let left = failures;
  global.fetch = async (url, opts = {}) => {
    let statement = '';
    try { statement = String(JSON.parse(opts.body).statement || ''); } catch { statement = ''; }
    if (/^\s*SELECT session_id, catalogs, schemas_str, tables_str FROM/.test(statement) && /LIMIT 1/.test(statement) && left > 0) {
      left -= 1;
      return W.answer({ statement_id: 's1', status: { state: 'FAILED', error: { message } } });
    }
    return base(url, opts);
  };
  return () => { global.fetch = base; };
};
const scopeReadsAnswering = (messages) => {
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
for (const route of ['/api/inspire/run-figures', '/api/inspire/value/answers']) {
  const call = (sid, person) => S.request('GET', `${route}?${W.DB}&session_id=${sid}${route.endsWith('answers') ? UC : ''}`, { person });
  test(`REQ-1419 ${route}: a non-launcher gets 403 when the scope table is missing and another person launched the session`, async () => {
    const sid = nextSid++;
    await W.seed({ sessionLaunchers: { [sid]: W.LAUNCHER } });
    const restore = scopeReadFailing(99, MISSING);
    let got;
    try { got = await call(sid, W.READER); } finally { restore(); }
    assert.equal(got.status, 403, got.text.slice(0, 300));
  });
  test(`REQ-1419 ${route}: a manager is not shown an unprobed session: App read refused, person read says not found, stays 403`, async () => {
    const sid = nextSid++;
    await W.seed({ sessionLaunchers: {} });
    const restore = scopeReadsAnswering(['[INSUFFICIENT_PERMISSIONS] scope read refused', MISSING]);
    let got;
    try { got = await call(sid, W.READER); } finally { restore(); }
    assert.equal(got.status, 403, got.text.slice(0, 300));
  });
}
