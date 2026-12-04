// d00_4 (RC7W-W1a-06, RC7W-W8-03): the Start all-runs value answers from a few grouped statements, never one per run or per use case.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const OWNER = 'owner@example.com';

test('value totals for 45 runs uses at most 2 SQL statements', async () => {
  const ids = Array.from({ length: 45 }, (_, i) => String(9000 + i));
  S.reset({ notebookPresent: true, launchers: Object.fromEntries(ids.map((id) => [id, OWNER])), sessionLaunchers: Object.fromEntries(ids.map((id) => [id, OWNER])),
    sessionList: ids.map((id) => ({ session_id: id, business_name: `Biz ${id}`, completed_percent: 100, create_at: '2026-11-01', business_runs: 1, business_rank: 1 })) });
  const q = new URLSearchParams({ inspire_database: S.APP_DB, warehouse_id: 'wh1' });
  const got = await S.request('GET', `/api/inspire/value/totals?${q}`, { person: OWNER });
  assert.equal(got.status, 200, got.text.slice(0, 300));
  const sql = S.state.calls.filter((c) => c.path === '/api/2.0/sql/statements' && c.category === 'action' && /__inspire_(session|usecases|value|implement|launch)/.test(c.statement));
  assert.ok(sql.length <= 2, `${sql.length} statements: ${sql.map((c) => c.statement.slice(0, 60)).join(' | ')}`);
});
