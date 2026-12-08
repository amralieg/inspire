// d6b acceptance (REQ-587 T-587-UI-09 client half): runPlanClient.js talks to the d6 run-plan routes. Routes and shapes follow
// app/backend/test/d6RunPlans.test.js. fetch is mocked. The d6b builder may not edit this file.
import test from 'node:test';
import assert from 'node:assert/strict';

const CTX = { token: 'tok', databricksHost: 'https://workspace.example.com', inspireDatabase: 'main.inspire', warehouseId: 'wh1' };

async function load() {
  let mod;
  try { mod = await import('../../src/lib/runPlanClient.js'); } catch (err) { assert.fail(`app/frontend/src/lib/runPlanClient.js is missing: ${err.message}`); }
  for (const name of ['launchPlan', 'listRuns', 'startRun', 'cancelRun']) assert.equal(typeof mod[name], 'function', `runPlanClient exports ${name}`);
  return mod;
}

function mockFetch(answer) {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method || 'GET', body: init.body ? JSON.parse(init.body) : null, headers: init.headers || {} });
    return new Response(JSON.stringify(answer), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  return calls;
}

test('T-587-UI-09: listRuns reads GET /api/inspire/runplans with the database, warehouse and session (must-fail on the base)', async () => {
  const { listRuns } = await load();
  const calls = mockFetch({ runs: [{ plan_id: 'p-1', status: 'running' }] });
  const got = await listRuns('5001', CTX);
  assert.deepEqual(got.map((r) => r.plan_id), ['p-1'], 'returns the runs array');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, 'GET');
  const url = new URL(calls[0].url, 'http://x');
  assert.equal(url.pathname, '/api/inspire/runplans');
  assert.equal(url.searchParams.get('inspire_database'), 'main.inspire');
  assert.equal(url.searchParams.get('warehouse_id'), 'wh1');
  assert.equal(url.searchParams.get('session_id'), '5001');
});

test('T-587-UI-09: startRun and cancelRun POST the plan id to their routes (must-fail on the base)', async () => {
  const { startRun, cancelRun } = await load();
  let calls = mockFetch({ plan_id: 'p-3', status: 'queued' });
  const started = await startRun('p-3', CTX);
  assert.equal(started.status, 'queued', 'the answer carries the new state (Queued while 2 run)');
  assert.equal(calls[0].method, 'POST');
  assert.equal(new URL(calls[0].url, 'http://x').pathname, '/api/inspire/runplans/start');
  assert.equal(calls[0].body.plan_id, 'p-3');
  assert.equal(calls[0].body.inspire_database, 'main.inspire');
  assert.equal(calls[0].body.warehouse_id, 'wh1');
  calls = mockFetch({ plan_id: 'p-3', status: 'cancelled' });
  await cancelRun('p-3', CTX);
  assert.equal(new URL(calls[0].url, 'http://x').pathname, '/api/inspire/runplans/cancel');
  assert.equal(calls[0].body.plan_id, 'p-3');
});

test('REQ-648: start, defer, cancel and move send the run\'s session id when the page knows it', async () => {
  const { startRun, deferRun, cancelRun, moveRun } = await load();
  const ctx = { ...CTX, sessionId: '1779' };
  for (const call of [() => startRun('p-3', ctx), () => deferRun('p-3', ctx), () => cancelRun('p-3', ctx), () => moveRun('p-3', 'up', ctx)]) {
    const calls = mockFetch({ plan_id: 'p-3', status: 'queued' });
    await call();
    assert.equal(calls[0].body.session_id, '1779');
  }
});

test('T-587-UI-09: launchPlan POSTs the runs with the launch params to /launch (must-fail on the base)', async () => {
  const { launchPlan } = await load();
  const calls = mockFetch({ runs: [] });
  const runs = [{ selected: true, plan: { plan_id: 'p-1' } }, { selected: false, plan: { plan_id: 'p-2' } }];
  await launchPlan(runs, { ...CTX, params: { '00_business_name': 'Example Co' } });
  assert.equal(calls[0].method, 'POST');
  assert.equal(new URL(calls[0].url, 'http://x').pathname, '/api/inspire/runplans/launch');
  assert.deepEqual(calls[0].body.runs, runs);
  assert.equal(calls[0].body.params['00_business_name'], 'Example Co');
  assert.equal(calls[0].body.inspire_database, 'main.inspire');
  assert.equal(calls[0].body.warehouse_id, 'wh1');
});
