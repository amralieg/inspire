const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const PERSON = 'l@example.com';
const launches = () => Object.values(S.state.runJobs).map((job) => job.tasks.find((t) => t.notebook_task).notebook_task.base_parameters);
const USE_CASES = [{ input_no: 1, name: 'Forecast weekly demand', description: 'Predict units per store and week' }];
const PARAMS = { '00_business_name': 'Example Co', '01_uc_metadata': 'main.sales', '04_table_election': 'All Tables', '05_discovery_type': 'Standard' };
const start = (name) => S.request('POST', '/api/inspire/match/start', { person: PERSON, body: { inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE, business_name: name, use_cases: USE_CASES, params: PARAMS } });

test('REQ-1368: a second start while the first run runs answers 409 with the same run id and starts no second run', async () => {
  S.reset({ notebookPresent: true, runStates: { 501: 'RUNNING', 502: 'RUNNING' } });
  const first = await start('Acme One');
  assert.equal(first.status, 200, first.text);
  const again = await start('Acme One');
  assert.equal(again.status, 409, again.text);
  assert.equal(again.data.run_id, first.data.run_id);
  assert.equal(launches().length, 1, 'one run');
});

test('REQ-1368: two starts pressed together start one run', async () => {
  S.reset({ notebookPresent: true, runStates: { 501: 'RUNNING', 502: 'RUNNING' } });
  const both = await Promise.all([start('Acme Two'), start('Acme Two')]);
  assert.deepEqual(both.map((r) => r.status).sort(), [200, 409], both.map((r) => r.text).join(' | '));
  assert.equal(launches().length, 1, 'one run');
});

test('REQ-1368: a start after the first run ended starts a new run', async () => {
  S.reset({ notebookPresent: true, runStates: { 501: 'RUNNING', 502: 'RUNNING' } });
  const first = await start('Acme Three');
  S.state.runStates[first.data.run_id] = { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS' };
  const next = await start('Acme Three');
  assert.equal(next.status, 200, next.text);
  assert.notEqual(next.data.run_id, first.data.run_id);
});
