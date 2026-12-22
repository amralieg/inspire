const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const noSessionTable = () => {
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

const read = async (path, id) => {
  await W.seed({ sessionLaunchers: { [id]: W.LAUNCHER } });
  const restore = noSessionTable();
  try { return await S.request('GET', path, { person: W.LAUNCHER }); } finally { restore(); }
};

test('REQ-1410: run-figures right after a Discover launch on a fresh install is 200 with empty figures', async () => {
  const got = await read(`/api/inspire/run-figures?${W.DB}&session_id=9501`, 9501);
  assert.equal(got.status, 200, got.text.slice(0, 300));
  const body = JSON.parse(got.text);
  assert.equal(body.total, 0);
  assert.deepEqual(body.preview_use_cases, []);
  assert.doesNotMatch(got.text, /TABLE_OR_VIEW_NOT_FOUND/);
});

test('REQ-1410: value/answers right after a Discover launch on a fresh install is 200 with no answers', async () => {
  const got = await read(`/api/inspire/value/answers?${W.DB}&session_id=9502&use_case_id=N01-U01`, 9502);
  assert.equal(got.status, 200, got.text.slice(0, 300));
  assert.deepEqual(JSON.parse(got.text), { answers: {} });
});
