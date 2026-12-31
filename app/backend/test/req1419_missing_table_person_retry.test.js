const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const MISSING = '[TABLE_OR_VIEW_NOT_FOUND] The table or view `__inspire_session` cannot be found.';
const failScopeRead = (onlyFirst) => {
  const base = global.fetch;
  let reads = 0;
  global.fetch = async (url, opts = {}) => {
    let statement = '';
    try { statement = String(JSON.parse(opts.body).statement || ''); } catch { statement = ''; }
    if (/^\s*SELECT session_id, catalogs, schemas_str, tables_str FROM/.test(statement) && /LIMIT 1/.test(statement) && (!onlyFirst || ++reads === 1)) {
      return W.answer({ statement_id: 's1', status: { state: 'FAILED', error: { message: MISSING } } });
    }
    return base(url, opts);
  };
  return () => { global.fetch = base; };
};
const url = (id) => `/api/inspire/run-figures?${W.DB}&session_id=${id}`;

test('REQ-1419: a non-launcher is refused 403 when the scope table is missing', async () => {
  await W.seed({});
  const restore = failScopeRead(false);
  let got;
  try { got = await S.request('GET', url(W.SECRET), { person: W.READER }); } finally { restore(); }
  assert.equal(got.status, 403, got.text.slice(0, 300));
});

test('REQ-1419: the App read saying the table is missing still lets the person read decide the scope', async () => {
  await W.seed({ sessionLaunchers: {} });
  const restore = failScopeRead(true);
  let got;
  try { got = await S.request('GET', url(W.SECRET), { person: W.READER }); } finally { restore(); }
  assert.equal(got.status, 403, got.text.slice(0, 300));
});
