const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const feedback = require(path.resolve(__dirname, '../lib/inspireFeedback'));
feedback.isMissingTableError = () => false;

const W = require('./support/sec02World');
const { S } = W;
test.after(() => S.stopServer());

test('REQ-1395 must-fail: a planted missing-table classifier that never matches turns the fresh-session read into a 500', async () => {
  const id = 9700;
  await W.seed({ sessionLaunchers: { [id]: W.LAUNCHER } });
  const base = global.fetch;
  global.fetch = async (url, opts = {}) => {
    let statement = '';
    try { statement = String(JSON.parse(opts.body).statement || ''); } catch { statement = ''; }
    if (/^\s*SELECT session_id, catalogs, schemas_str, tables_str FROM/.test(statement) && /LIMIT 1/.test(statement)) {
      return W.answer({ statement_id: 's1', status: { state: 'FAILED', error: { message: '[TABLE_OR_VIEW_NOT_FOUND] The table or view `__inspire_session` cannot be found.' } } });
    }
    return base(url, opts);
  };
  let got;
  try { got = await S.request('GET', `/api/inspire/run-figures?${W.DB}&session_id=${id}`, { person: W.LAUNCHER }); } finally { global.fetch = base; }
  assert.notEqual(got.status, 200, got.text.slice(0, 300));
});
