// c52 A26: the Review tab reads match/result without a run id. A Match run that ended in failure must read 'failed' (not 'running' forever):
// the route finds the session's own run in the run plans.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const PERSON = 'l@example.com';
const hook = () => (sql) => {
  if (!/^\s*(SELECT|WITH)\b/i.test(sql)) return null;
  if (/__inspire_match_input/.test(sql)) return S.sqlResult(['session_id', 'input_no', 'name', 'description', 'event_at'], [['1001', '1', 'Forecast', '', '2026-11-28T09:00:00Z']]);
  if (/__inspire_match\b|__inspire_match_decision/.test(sql)) return S.sqlResult(['session_id'], []);
  return null;
};
const query = `/api/inspire/match/result?inspire_database=${S.APP_DB}&warehouse_id=${S.APP_WAREHOUSE}&session_id=1001`;
const plan = { plan_id: 'match-1001', session_id: '1001', plan_json: '{}', status: 'running', job_run_id: '801', updated_at: '2026-11-28T09:00:00Z', owner: PERSON, launch_json: '{}' };

for (const [life, result, want] of [['INTERNAL_ERROR', 'FAILED', 'failed'], ['RUNNING', null, 'running'], ['TERMINATED', 'SUCCESS', 'done']]) {
  test(`A26: no run_id, session run ${life} reads ${want}`, async () => {
    S.reset({ runStates: { 801: { life_cycle_state: life, ...(result ? { result_state: result } : {}) } } });
    S.state.runPlanRows.push({ ...plan });
    S.state.sqlHook = hook();
    const got = await S.request('GET', query, { person: PERSON });
    assert.equal(got.status, 200, got.text);
    assert.equal(got.data.state, want);
  });
}
