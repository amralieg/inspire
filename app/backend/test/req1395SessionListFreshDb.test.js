// REQ-1395 (C89-MISSINGTABLE-500) class sweep: every reader of __inspire_session reads a missing table on a fresh database as "no runs / no scope",
// never a 500. This file covers the runs list (GET /api/inspire/sessions), the one reader the sibling test does not. visibleSessions itself is only
// reached with sessions read from that table, so a missing table never reaches it with a non-empty list.
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const MISSING = '[TABLE_OR_VIEW_NOT_FOUND] The table or view `__inspire_session` cannot be found.';
const breakSessionTable = (message) => {
  const base = global.fetch;
  global.fetch = async (url, opts = {}) => {
    let statement = '';
    try { statement = String(JSON.parse(opts.body).statement || ''); } catch { statement = ''; }
    if (/__inspire_session/.test(statement)) return W.answer({ statement_id: 's1', status: { state: 'FAILED', error: { message } } });
    return base(url, opts);
  };
  return () => { global.fetch = base; };
};
const listRuns = async (message) => {
  await W.seed({});
  const restore = breakSessionTable(message);
  try { return await S.request('GET', `/api/inspire/sessions?${W.DB}`, { person: W.LAUNCHER }); } finally { restore(); }
};
// The must-keep check, shared with the planted must-fail below.
const assertFreshDbListsNothing = (got) => {
  assert.equal(got.status, 200, got.text.slice(0, 300));
  assert.doesNotMatch(got.text, /TABLE_OR_VIEW_NOT_FOUND/);
};

test('REQ-1395 runs list: a fresh database with no __inspire_session lists no runs (200), not a 500', async () => {
  assertFreshDbListsNothing(await listRuns(MISSING));
});

test('REQ-1395 runs list: a different read failure is still an error, never an empty list', async () => {
  const got = await listRuns('[INSUFFICIENT_PERMISSIONS] cannot read the table');
  assert.notEqual(got.status, 200, got.text.slice(0, 300));
});

test('REQ-1395 planted must-fail: a list that answers the missing table with a 500 is caught by the check', () => {
  const broken = { status: 500, text: JSON.stringify({ error: MISSING }) };
  assert.throws(() => assertFreshDbListsNothing(broken));
});
