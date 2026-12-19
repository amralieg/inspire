// REQ-1260: the session check ahead of every route read the session scope and then the launch record, one after the other. Neither needs the
// other, so they are one wave (the cold preflight spent about 0.5 s there). A colleague who is not the launcher is the case that reads both.
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const asColleague = () => {
  S.state.person = W.COLLEAGUE;
  return { headers: { 'x-forwarded-email': W.COLLEAGUE, 'x-forwarded-access-token': S.PERSON_TOKEN }, dbHost: 'https://workspace.example.com',
    query: { inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE }, body: {} };
};

test('REQ-1260: the session scope read and the launch record read run together', async () => {
  await W.seed();
  const inner = global.fetch;
  let inflight = 0;
  let most = 0;
  global.fetch = async (url, opts = {}) => {
    const sql = (() => { try { return String(JSON.parse(opts.body).statement || ''); } catch { return ''; } })();
    if (!/__inspire_session|__inspire_launch/.test(sql)) return inner(url, opts);
    inflight += 1;
    most = Math.max(most, inflight);
    try {
      await new Promise((r) => setTimeout(r, 80));
      return await inner(url, opts);
    } finally {
      inflight -= 1;
    }
  };
  try {
    const { sessionHidden } = require('../server');
    assert.equal(await sessionHidden(asColleague(), W.OPEN), null, 'the colleague may read the open session');
  } finally {
    global.fetch = inner;
  }
  assert.ok(most >= 2, `the scope and the launch record were read ${most} at a time; they must be read together`);
});

test('REQ-1260: a refusal still comes from the same check (must-keep)', async () => {
  await W.seed();
  const { sessionHidden } = require('../server');
  S.state.person = W.READER;
  const req = { headers: { 'x-forwarded-email': W.READER, 'x-forwarded-access-token': S.PERSON_TOKEN }, dbHost: 'https://workspace.example.com',
    query: { inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE }, body: {} };
  const hidden = await sessionHidden(req, W.SECRET);
  assert.ok(hidden && hidden.status === 403);
});
