// d00_4 (RC7W-W1a-06, RC7W-W8-03): the Start all-runs value answers from a few grouped statements, never one per run or per use case.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const OWNER = 'owner@example.com';

test('value totals for 45 runs uses a constant number of SQL statements (at most 9)', async () => {
  const ids = Array.from({ length: 45 }, (_, i) => String(9000 + i));
  S.reset({ notebookPresent: true, launchers: Object.fromEntries(ids.map((id) => [id, OWNER])), sessionLaunchers: Object.fromEntries(ids.map((id) => [id, OWNER])),
    sessionList: ids.map((id) => ({ session_id: id, business_name: `Biz ${id}`, completed_percent: 100, create_at: '2026-11-01', business_runs: 1, business_rank: 1 })) });
  const q = new URLSearchParams({ inspire_database: S.APP_DB, warehouse_id: 'wh1' });
  const got = await S.request('GET', `/api/inspire/value/totals?${q}`, { person: OWNER });
  assert.equal(got.status, 200, got.text.slice(0, 300));
  const sql = S.state.calls.filter((c) => c.path === '/api/2.0/sql/statements' && c.category === 'action' && /__inspire_(session|usecases|value|implement|launch)/.test(c.statement));
  assert.ok(sql.length <= 9, `${sql.length} statements: ${sql.map((c) => c.statement.slice(0, 60)).join(' | ')}`);
});

// d00_4b: with use cases that carry a Measure rule and a result table, the statement count must not grow with the use cases.
async function statementsFor(perRun) {
  const ids = Array.from({ length: 45 }, (_, i) => String(9000 + i));
  const rule = JSON.stringify({ use_case_name: 'App', money: { currency: 'convert', base: 'USD', value: { method: 'fixed', amount: 50, currency: 'USD' } }, config: { result_table: 'c.s.t' } });
  const ucs = ids.flatMap((sid) => Array.from({ length: perRun }, (_, k) => ({ sid, id: `${sid}-${k}` })));
  S.reset({ notebookPresent: true, launchers: Object.fromEntries(ids.map((id) => [id, OWNER])), sessionLaunchers: Object.fromEntries(ids.map((id) => [id, OWNER])),
    sessionList: ids.map((id) => ({ session_id: id, business_name: `Biz ${id}`, completed_percent: 100, create_at: '2026-11-01', business_runs: 1, business_rank: 1 })) });
  S.state.sqlHook = (sql) => {
    if (sql.includes('_summary`')) return S.sqlResult(['use_case_id', 'kpi_baseline'], ucs.map((u) => [u.id, '1000']));
    if (sql.includes('ORDER BY spec_version')) return S.sqlResult(['session_id', 'use_case_id', 'spec'], ucs.map((u) => [u.sid, u.id, rule]));
    if (/AS value_estimate/.test(sql)) return S.sqlResult(['session_id', 'id', 'business_domain', 'value_estimate'], ucs.map((u) => [u.sid, u.id, 'D', null]));
    return null;
  };
  const q = new URLSearchParams({ inspire_database: S.APP_DB, warehouse_id: 'wh1' });
  const got = await S.request('GET', `/api/inspire/value/totals?${q}`, { person: OWNER });
  assert.equal(got.status, 200, got.text.slice(0, 300));
  return S.state.calls.filter((c) => c.path === '/api/2.0/sql/statements' && c.category === 'action' && /__inspire_|_summary/.test(c.statement)).length;
}

test('value totals statement count does not grow with use cases and is at most 9', async () => {
  const few = await statementsFor(1);
  const many = await statementsFor(20);
  assert.ok(many <= 9 && many <= few, `1 use case/run: ${few} statements; 20 use cases/run: ${many}`);
});
