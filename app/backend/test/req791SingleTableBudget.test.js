const test = require('node:test');
const assert = require('node:assert/strict');

test('REQ-791: a table link read whose columns never answer ends at the time budget as a partial answer', async () => {
  const before = process.env.INSPIRE_DB_ANSWER_MS;
  process.env.INSPIRE_DB_ANSWER_MS = '1500';
  const S = require('./support/serverApp');
  try {
    S.reset();
    S.state.holdFetch = (u, method) => method === 'POST' && /statements/.test(u.pathname) && S.state.hold === true;
    S.state.sqlHook = (sql) => { if (/information_schema\.columns/i.test(sql) && /table_schema/.test(sql)) S.state.hold = true; return null; };
    const started = Date.now();
    const got = await S.request('POST', `/api/relationships?warehouse_id=${S.APP_WAREHOUSE}`, { person: 'l@example.com', body: { table: 'cat0.s0.a', tables: ['cat0.s0.a', 'cat0.s0.b'], budget_ms: 300 } });
    assert.equal(got.status, 200, String(got.text).slice(0, 300));
    assert.equal(got.data.partial, true);
    assert.match(got.data.partial_note, /time budget/);
    assert.ok(Date.now() - started < 1400, `took ${Date.now() - started} ms`);
    await new Promise((r) => setTimeout(r, 1700));
  } finally {
    if (before === undefined) delete process.env.INSPIRE_DB_ANSWER_MS; else process.env.INSPIRE_DB_ANSWER_MS = before;
    S.stopServer();
  }
});
