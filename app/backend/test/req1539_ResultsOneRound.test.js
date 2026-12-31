const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const RESULTS = JSON.stringify({ title: 'Example Co', domains: [{ domain_name: 'Sales', use_cases: [{ No: 'N01-U01', Name: 'Forecast weekly demand' }] }] });
const query = `/api/inspire/results?inspire_database=${S.APP_DB}&warehouse_id=${S.APP_WAREHOUSE}&session_id=1001`;

test('REQ-1539: an opened session reads its pending artifacts beside its results, not after them', async () => {
  S.reset();
  S.state.sqlHook = (sql) => (/__inspire_session/.test(sql) && /results_json/.test(sql)
    ? S.sqlResult(['results_json', 'completed_on', 'session_id', 'generation_path'], [[RESULTS, '2026-11-28T10:00:00Z', '1001', '']]) : null);
  S.state.delayFetch = (_u, _m, call) => (/results_json, completed_on/.test(call.statement) ? 1500 : 0);
  const pendingRead = () => S.state.calls.some((c) => /SELECT pending_artifacts FROM/.test(c.statement));
  const answered = S.request('GET', query, { person: 'l@example.com' });
  for (let i = 0; i < 20 && !pendingRead(); i += 1) await new Promise((r) => setTimeout(r, 50));
  assert.ok(S.state.calls.some((c) => /results_json, completed_on/.test(c.statement)), 'the results statement was sent');
  assert.ok(pendingRead(), 'the pending artifacts read started while the results statement was still running');
  assert.equal((await answered).status, 200);
});
