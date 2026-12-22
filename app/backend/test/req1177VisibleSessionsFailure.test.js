const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const scopeListReadFailing = () => {
  const base = global.fetch;
  global.fetch = async (url, opts = {}) => {
    let statement = '';
    try { statement = String(JSON.parse(opts.body).statement || ''); } catch { statement = ''; }
    if (/^\s*SELECT session_id, catalogs, schemas_str, tables_str FROM .*WHERE session_id IN \(/.test(statement)) {
      return W.answer({ statement_id: 's1', status: { state: 'FAILED', error: { message: '[INSUFFICIENT_PERMISSIONS] scope list read refused' } } });
    }
    return base(url, opts);
  };
  return () => { global.fetch = base; };
};

test('REQ-1177 REQ-1218: a failed scope read of the session list is an error, never "No completed session found"', async () => {
  await W.seed();
  const restore = scopeListReadFailing();
  try {
    const got = await S.request('GET', `/api/inspire/results?${W.DB}`, { person: W.COLLEAGUE });
    assert.notEqual(got.status, 200, got.text.slice(0, 240));
    assert.doesNotMatch(got.text, /No completed session found/);
  } finally { restore(); }
});
