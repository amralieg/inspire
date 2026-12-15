const test = require('node:test');
const assert = require('node:assert/strict');
const { createGenieJobGuard } = require('../lib/genieJobGuard');
const { makeApp, listen } = require('./support/implementApp');

function clock(start = 1_000_000) {
  let t = start;
  return { now: () => t, advance: (ms) => { t += ms; } };
}

test('a second Genie job for a session is refused while the first is starting or running', async () => {
  const c = clock();
  const guard = createGenieJobGuard({ now: c.now });
  const states = { r1: 'RUNNING' };
  const runState = async (id) => states[id] ?? null;
  assert.equal((await guard.claim('s1', runState)).ok, true);
  assert.equal((await guard.claim('s1', runState)).ok, false, 'a double click while the job is being created');
  assert.equal((await guard.claim('s2', runState)).ok, true, 'other sessions are not blocked');
  guard.launched('s1', { run_id: 'r1', job_run_url: 'https://x/run/r1' });
  const refused = await guard.claim('s1', runState);
  assert.equal(refused.ok, false);
  assert.equal(refused.entry.run_id, 'r1');
  states.r1 = 'TERMINATED';
  assert.equal((await guard.claim('s1', runState)).ok, true, 'a finished job no longer blocks');
});

test('a failed launch clears the claim and a stale start or an old unknown run does not block forever', async () => {
  const c = clock();
  const guard = createGenieJobGuard({ now: c.now });
  const unknown = async () => { throw new Error('jobs api down'); };
  await guard.claim('s1', unknown);
  guard.failed('s1');
  assert.equal((await guard.claim('s1', unknown)).ok, true);
  c.advance(11 * 60 * 1000);
  assert.equal((await guard.claim('s1', unknown)).ok, true, 'a start that never finished expires after 10 minutes');
  guard.launched('s1', { run_id: 'r9' });
  assert.equal((await guard.claim('s1', unknown)).ok, false, 'an unreadable recent run is treated as still running');
  c.advance(4 * 60 * 60 * 1000);
  assert.equal((await guard.claim('s1', unknown)).ok, true, 'after 3 hours an unreadable run no longer blocks');
});

test('two requests that race while the previous run is being checked launch at most one job', async () => {
  const guard = createGenieJobGuard();
  guard.launched('s1', { run_id: 'r1' });
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const slow = async () => { await gate; return 'TERMINATED'; };
  const first = guard.claim('s1', slow);
  const second = await guard.claim('s1', slow);
  release();
  assert.deepEqual([(await first).ok, second.ok], [true, false]);
});

// REQ-070 R04: the real route, pressed twice at once, answers 200 then 409 and starts one build. Fails if the second press is accepted.
test('a double press of Build on /implement/submit answers 200 and 409 and starts one build job', async () => {
  const made = makeApp({
    useCase: { id: 'N01-U01', use_case: 'Assess water assets', primary_table: 'main.s.orders', tables_involved: 'main.s.orders' },
    me: { applicationId: 'app-sp-2', displayName: 'riverside-assets' },
    tokenKind: 'app', forwardedToken: 'person-tok', history: [], columns: [], triggerDelayMs: 300,
  });
  const srv = await listen(made.app);
  const spec = {
    use_case_id: 'N01-U01', use_case_name: 'Assess water assets',
    config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' },
    outputs: { dashboard: true, genie_space: true, alert: false, app: true, app_name: 'riverside-assets', app_access: 'sp' },
  };
  const press = () => fetch(`${srv.url}/api/inspire/implement/submit`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', spec, rebuild_as_is: true }) });
  try {
    const [a, b] = await Promise.all([press(), press()]);
    const got = [a.status, b.status].sort();
    assert.deepEqual(got, [200, 409], `the two presses answered ${got.join(' and ')}`);
    const refused = await (a.status === 409 ? a : b).json();
    assert.match(JSON.stringify(refused), /already starting a build/);
    assert.equal(made.jobs.length, 1, 'one build job started, not two');
  } finally {
    await srv.close();
  }
});
