// REQ-806 item 10, CC-1 and CC-5: two runs of one App launched together keep their own job, run id and parameters; cancelling one touches only that run.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const ME = 'analyst@example.com';
const launchBody = (session, name) => ({ params: { '00_business_name': name, '02_inspire_database': S.APP_DB, '14_session_id': session, '01_uc_metadata': 'main.s.t' } });
const paramsOf = (job) => JSON.stringify(job || {});

test('CC-1: two launches in flight together get two run ids and each run carries only its own session and business', async () => {
  S.reset({ notebookPresent: true, runStates: {} });
  const [a, b] = await Promise.all([
    S.request('POST', '/api/run', { person: ME, body: launchBody('7701', 'AlphaCo') }),
    S.request('POST', '/api/run', { person: ME, body: launchBody('7702', 'BetaCo') }),
  ]);
  assert.equal(a.status, 200, a.text);
  assert.equal(b.status, 200, b.text);
  assert.notEqual(a.data.run_id, b.data.run_id, 'two runs, two ids');
  const jobA = paramsOf(S.state.runJobs[String(a.data.run_id)]);
  const jobB = paramsOf(S.state.runJobs[String(b.data.run_id)]);
  assert.match(jobA, /7701/); assert.doesNotMatch(jobA, /7702|BetaCo/);
  assert.match(jobB, /7702/); assert.doesNotMatch(jobB, /7701|AlphaCo/);
});

test('CC-5: cancelling run A sends one cancel for A only, and run B still reads RUNNING', async () => {
  S.reset({ notebookPresent: true, runStates: {} });
  const a = (await S.request('POST', '/api/run', { person: ME, body: launchBody('7711', 'AlphaCo') })).data.run_id;
  const b = (await S.request('POST', '/api/run', { person: ME, body: launchBody('7712', 'BetaCo') })).data.run_id;
  S.state.runStates[a] = { life_cycle_state: 'RUNNING' };
  S.state.runStates[b] = { life_cycle_state: 'RUNNING' };
  S.state.launchers[a] = ME; S.state.launchers[b] = ME;
  const cancelled = await S.request('POST', `/api/run/${a}/cancel`, { person: ME });
  assert.equal(cancelled.status, 200, cancelled.text);
  const cancels = S.state.calls.filter((c) => c.path === '/api/2.1/jobs/runs/cancel');
  assert.equal(cancels.length, 1);
  assert.equal(String(JSON.parse(cancels[0].raw).run_id), String(a), 'the cancel names run A');
  S.state.runStates[a] = { life_cycle_state: 'TERMINATED', result_state: 'CANCELED' };
  const read = await S.request('GET', `/api/run/${b}`, { person: ME });
  assert.equal(read.status, 200, read.text);
  assert.equal(read.data.life_cycle_state, 'RUNNING', 'run B is unaffected');
});
