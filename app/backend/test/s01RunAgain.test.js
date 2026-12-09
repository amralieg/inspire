// REQ-593a C47-S01 T-S01-10: run-again passes the agent version recorded on the run (22_run_agent_version); a new launch never carries it.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const ME = 'launcher@example.com';
const PARAMS = { '00_business_name': 'Acme', '02_inspire_database': S.APP_DB, '14_session_id': '7100', '15_operation': 'Discover Use Cases' };

async function failedRun(tags, params = PARAMS) {
  S.reset({ notebookPresent: true, managers: [], runStates: {} });
  const first = await S.request('POST', '/api/run', { person: ME, body: { params } });
  assert.equal(first.status, 200, first.text.slice(0, 300));
  S.state.runStates[first.data.run_id] = { life_cycle_state: 'TERMINATED', result_state: 'FAILED', ...(tags ? { tags } : {}) };
  S.state.launchers[first.data.run_id] = ME;
  return { runId: first.data.run_id, first: S.state.createdJob.tasks[0].notebook_task.base_parameters };
}

test('T-S01-10: run-again sets 22_run_agent_version from the run record; a new launch, forged or not, never carries it', async () => {
  const fresh = await failedRun(null, { ...PARAMS, '22_run_agent_version': 'v0.0.1' });
  assert.ok(!('22_run_agent_version' in fresh.first), 'a client value never survives on a new launch');
  const again = await S.request('POST', `/api/run/${fresh.runId}/again`, { person: ME, body: { session_id: '7200' } });
  assert.equal(again.status, 200, again.text.slice(0, 300));
  assert.ok(!('22_run_agent_version' in S.state.createdJob.tasks[0].notebook_task.base_parameters), 'none recorded passes none');
  const tagged = await failedRun({ inspire_version: 'v1.6.1' });
  const second = await S.request('POST', `/api/run/${tagged.runId}/again`, { person: ME, body: { session_id: '7300' } });
  assert.equal(second.status, 200, second.text.slice(0, 300));
  assert.equal(S.state.createdJob.tasks[0].notebook_task.base_parameters['22_run_agent_version'], 'v1.6.1');
});
