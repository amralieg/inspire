const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../lib/launchLedger');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const LIST = `/api/inspire/sessions?inspire_database=${S.APP_DB}&warehouse_id=${S.APP_WAREHOUSE}&all=1`;
const runParams = (sid, business = 'Acme') => ({ params: { '00_business_name': business, '02_inspire_database': S.APP_DB, '14_session_id': sid, '15_operation': 'Discover Use Cases' } });
const launch = async (sid, runId, business) => {
  S.state.nextRunId = runId;
  const got = await S.request('POST', '/api/run', { person: 'launcher@example.com', body: runParams(sid, business) });
  assert.equal(got.status, 200, got.text.slice(0, 300));
};
const list = async (person = 'reader@example.com') => {
  const got = await S.request('GET', LIST, { person });
  assert.equal(got.status, 200, got.text.slice(0, 300));
  return got.data.sessions;
};

test('a run the App launched shows on Start as Starting before the agent writes its first row, with its business and run', async () => {
  S.reset({ notebookPresent: true, runStates: { 701: 'PENDING' } });
  await launch('7001', 701, 'Acme');
  const sessions = await list();
  assert.equal(sessions.length, 1);
  const [row] = sessions;
  assert.deepEqual([row.session_id, row.run_id, row.starting, row.business_name, row.completed_percent], ['7001', '701', true, 'Acme', 0]);
  assert.deepEqual([row.widget_values.business, row.widget_values.operation_mode, row.widget_values.inspire_database], ['Acme', 'Discover Use Cases', S.APP_DB]);
  assert.ok(row.create_at && row.last_updated);
  const reads = S.state.calls.filter((c) => c.path === '/api/2.1/jobs/runs/get');
  assert.deepEqual(reads.map((c) => [c.query, c.token]), [['?run_id=701', 'app-sp-token']], 'the recorded run is read with the App token, as GET /api/run does');
});

test('a starting run sits above the runs that already wrote rows, and leaves once its own row exists (must-exclude)', async () => {
  S.reset({ notebookPresent: true, runStates: { 702: 'RUNNING' }, sessionList: [{ session_id: '6001', business_name: 'Beta', completed_percent: 100, create_at: '2026-11-01T09:00:00Z', business_runs: 1, business_rank: 1 }] });
  await launch('7002', 702, 'Gamma');
  assert.deepEqual((await list()).map((s) => [s.session_id, Boolean(s.starting)]), [['7002', true], ['6001', false]]);
  S.state.sessionList.unshift({ session_id: '7002', business_name: 'Gamma', completed_percent: 3, create_at: '2026-11-02T10:01:00Z', business_runs: 1, business_rank: 1 });
  assert.deepEqual((await list()).map((s) => [s.session_id, Boolean(s.starting)]), [['7002', false], ['6001', false]], 'listed once, from its own row');
  S.state.sessionList.shift();
  S.state.knownSessions.push('7002');
  assert.deepEqual((await list()).map((s) => s.session_id), ['6001'], 'a row that exists beyond the list cap is not shown again as starting');
});

test('finished, unknown, regenerated, reopened, other-database and mismatched runs never show as starting (must-exclude)', async () => {
  for (const life of ['TERMINATED', 'TERMINATING', 'SKIPPED', 'INTERNAL_ERROR']) {
    S.reset({ notebookPresent: true, runStates: { 703: life } });
    await launch('7003', 703);
    assert.deepEqual(await list(), [], life);
  }
  S.reset({ notebookPresent: true, runStates: {} });
  await launch('7004', 704);
  assert.deepEqual(await list(), [], 'a run the workspace no longer knows');
  S.reset({ notebookPresent: true, runStates: { 705: 'PENDING' } });
  await launch('7005', 705);
  S.state.launches[0].run_type = 'genie_regen';
  assert.deepEqual(await list(), [], 'not a discovery run');
  S.state.launches[0].run_type = 'discovery';
  S.state.launches[0].opened_session = 'false';
  assert.deepEqual(await list(), [], 'a launch that reused a session that already existed');
  S.state.launches[0].opened_session = 'true';
  S.state.launches[0].inspire_database = 'other.inspire';
  assert.deepEqual(await list(), [], 'a run that writes to another Inspire database');
  S.state.calls.length = 0;
  const other = await S.request('GET', `/api/inspire/sessions?inspire_database=other.inspire&warehouse_id=${S.APP_WAREHOUSE}&all=1`, { person: 'reader@example.com' });
  assert.equal(other.status, 200, other.text.slice(0, 300));
  // SEC-07 (server.js:123): a person who does not manage the App is given the App's own database in place of the one they name, so the
  // other-database run is not starting for them. REQ-418: a manager's named database is kept, and it is read as the App (no person token).
  assert.deepEqual(other.data.sessions, [], 'a person who does not manage the App is read in the App database, where the other-database run is not listed');
  S.state.managers = ['boss@example.com'];
  S.state.calls.length = 0;
  const managed = await S.request('GET', `/api/inspire/sessions?inspire_database=other.inspire&warehouse_id=${S.APP_WAREHOUSE}&all=1`, { person: 'boss@example.com' });
  assert.equal(managed.status, 200, managed.text.slice(0, 300));
  assert.deepEqual(managed.data.sessions.map((s) => [s.session_id, s.run_id, s.starting]), [['7005', '705', true]], 'the run shows as starting in the database it writes to');
  // SEC-02: the person's own LIMIT 0 probe of a session's tables (the session check) is the one read that carries the person token.
  assert.deepEqual(S.state.calls.filter((c) => c.token === S.PERSON_TOKEN && !['auth', 'policy'].includes(c.category) && !/LIMIT 0\s*$/.test(c.statement || '')).map((c) => c.path), []);
  S.state.launches[0].inspire_database = S.APP_DB;
  S.state.launches[0].session_id = '7999';
  assert.deepEqual(await list(), [], 'the run carries another session id than the ledger');
});

test('when the launch ledger cannot be read, Start still lists the runs that wrote rows', async () => {
  S.reset({ notebookPresent: true, runStates: { 706: 'PENDING' }, sessionList: [{ session_id: '6002', business_name: 'Beta', completed_percent: 100, create_at: '2026-11-01T09:00:00Z', business_runs: 1, business_rank: 1 }] });
  await launch('7006', 706);
  S.state.conflictOn = (sql) => (/AS run_id, session_id, launched_at/.test(sql) ? '[INSUFFICIENT_PERMISSIONS] the App cannot read its ledger' : '');
  assert.deepEqual((await list()).map((s) => s.session_id), ['6002']);
});

test('the starting statements filter in SQL, take only numeric session ids, and a run row needs a live state', () => {
  const table = L.launchTableName(S.APP_DB);
  const st = L.startingLaunchStatement(table, 'Main.Inspire');
  assert.match(st.sql, /WHERE inspire_database = :inspire_database AND run_type = 'discovery' AND opened_session AND launched_at > current_timestamp\(\) - INTERVAL 1 DAY ORDER BY launched_at DESC LIMIT 10$/);
  assert.deepEqual(st.parameters, [{ name: 'inspire_database', value: 'main.inspire', type: 'STRING' }]);
  assert.equal(L.startingLaunchStatement(table, 'not-a-db'), null);
  const seen = L.sessionsSeenStatement(S.APP_DB, ['7', 'x', '7', '8; DROP']);
  assert.match(seen.sql, /WHERE session_id IN \(:s0\)$/);
  assert.deepEqual(seen.parameters, [{ name: 's0', value: '7', type: 'BIGINT' }]);
  assert.equal(L.sessionsSeenStatement(S.APP_DB, ['x']), null);
  const live = { state: { life_cycle_state: 'QUEUED' }, tasks: [{ notebook_task: { base_parameters: { '00_business_name': 'Acme', '14_session_id': '9' } } }] };
  assert.equal(L.startingSessionRow({ run_id: '1', session_id: '9', launched_at: 't' }, live, S.APP_DB).business_name, 'Acme');
  assert.equal(L.startingSessionRow({ run_id: '1', session_id: '9' }, { state: {} }, S.APP_DB), null);
  assert.equal(L.startingSessionRow({ run_id: '1', session_id: '9' }, null, S.APP_DB), null);
});

test('REQ-189: a busy or timed-out warehouse answers the sessions list 503 with the plain reason, never 500; a real failure stays 500', async () => {
  const failing = (message) => ({ sqlHook: (sql) => (/__inspire_session\b/.test(sql) ? { statement_id: 's1', status: { state: 'FAILED', error: { error_code: message.code, message: message.text } } } : null) });
  S.reset(failing({ code: 'TEMPORARILY_UNAVAILABLE', text: 'The SQL warehouse is temporarily unavailable.' }));
  const busy = await S.request('GET', LIST, { person: 'reader@example.com' });
  assert.equal(busy.status, 503, busy.text.slice(0, 300));
  assert.match(busy.data.error, /temporarily unavailable/);
  S.reset(failing({ code: 'INTERNAL_ERROR', text: 'Unexpected failure in the query.' }));
  assert.equal((await S.request('GET', LIST, { person: 'reader@example.com' })).status, 500);
});

test('RC11K-K16-02: the visibility check of the listed runs starts before the starting-run reads finish, so the list does not wait for them in series', async () => {
  S.reset({ notebookPresent: true, runStates: { 706: 'PENDING' }, sessionList: [{ session_id: '6002', business_name: 'Beta', completed_percent: 100, create_at: '2026-11-01T09:00:00Z', business_runs: 1, business_rank: 1 }] });
  await launch('7006', 706, 'Delta');
  S.state.calls.length = 0;
  assert.deepEqual((await list()).map((s) => s.session_id), ['7006', '6002']);
  const at = (test) => S.state.calls.findIndex(test);
  const scopeRead = at((c) => /schemas_str, tables_str FROM/.test(c.statement) && /session_id IN \(6002\)/.test(c.statement));
  const runRead = at((c) => c.path === '/api/2.1/jobs/runs/get');
  assert.ok(scopeRead >= 0 && runRead >= 0, `calls: ${S.state.calls.map((c) => c.path).join(' ')}`);
  assert.ok(scopeRead < runRead, `the listed runs' scope read (call ${scopeRead}) comes before the run-state read (call ${runRead})`);
});

test('REQ-1389: the currencies of the listed runs are read before the starting-run state read, not after the visibility checks (one fewer serial round on the runs list)', async () => {
  S.reset({ notebookPresent: true, runStates: { 706: 'PENDING' }, sessionList: [{ session_id: '6002', business_name: 'Beta', completed_percent: 100, create_at: '2026-11-01T09:00:00Z', business_runs: 1, business_rank: 1 }] });
  await launch('7006', 706, 'Delta');
  S.state.calls.length = 0;
  assert.deepEqual((await list()).map((s) => s.session_id), ['7006', '6002']);
  const at = (test) => S.state.calls.findIndex(test);
  const currencyRead = at((c) => /currency FROM/.test(c.statement || '') && /currency <> ''/.test(c.statement || ''));
  const runRead = at((c) => c.path === '/api/2.1/jobs/runs/get');
  assert.ok(currencyRead >= 0 && runRead >= 0, `calls: ${S.state.calls.map((c) => c.path).join(' ')}`);
  assert.ok(currencyRead < runRead, `the listed runs' currency read (call ${currencyRead}) comes before the run-state read (call ${runRead})`);
});

// C38-C08r1-01: a two-plan Match session read running 50% for good: plan 1 ended, plan 2 stayed queued because the App's timer cannot launch
// (RC7W-W2-08) and the owner's visit to the runs list never moved the queue. The list is that visit.
const planRow = (sid, n, status, job, owner = 'reader@example.com') => ({ plan_id: `m-${sid}-${n}`, session_id: sid, status, job_run_id: job, owner, updated_at: '2026-11-02T10:00:00Z',
  plan_json: JSON.stringify({ plan_version: 1, plan_id: `m-${sid}-${n}`, session_id: sid, run_type: 'Match', order: n, domain: `D${n}`, core_tables: [`main.d${n}.a`], planned_at: '2026-11-02T10:00:00Z' }),
  launch_json: JSON.stringify({ params: { ...runParams(sid).params, '15_operation': 'Match Use Cases' } }) });
const settle = async (done) => { for (let i = 0; i < 100 && !done(); i += 1) await new Promise((r) => setTimeout(r, 20)); };

test('C38-C08r1-01: the owner opening the runs list launches the queued second plan of a Match session that reads running 50%', async () => {
  S.reset({ notebookPresent: true, runStates: { 710: { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS' }, 711: 'PENDING' },
    sessionList: [{ session_id: '7010', business_name: 'Match', processing_status: 'running', completed_percent: 50, create_at: '2026-11-02T10:01:00Z', business_runs: 1, business_rank: 1 }] });
  S.state.runPlanRows.push(planRow('7010', 1, 'done', '710'), planRow('7010', 2, 'queued', null));
  S.state.nextRunId = 711;
  assert.deepEqual((await list()).map((s) => [s.session_id, s.completed_percent]), [['7010', 50]]);
  await settle(() => S.state.runPlanRows[1].status !== 'queued');
  assert.deepEqual(S.state.runPlanRows.map((r) => [r.status, r.job_run_id]), [['done', '710'], ['running', '711']]);
});

test('C38-C08r1-01: a session whose plans all ended is finalized at 100%, also when it already reads done at 50% (forward compatible)', async () => {
  S.reset({ notebookPresent: true, sessionList: [{ session_id: '7012', business_name: 'Match', processing_status: 'done', completed_percent: 50, create_at: '2026-11-02T10:01:00Z', business_runs: 1, business_rank: 1 }] });
  S.state.runPlanRows.push(planRow('7012', 1, 'done', '712'), planRow('7012', 2, 'cancelled', null));
  await list();
  const final = () => S.state.calls.find((c) => /^\s*UPDATE\b/.test(c.statement || '') && /__inspire_session`/.test(c.statement));
  await settle(final);
  assert.ok(final(), 'the session row is finalized');
  assert.match(final().statement, /completed_percent = 100/);
  assert.match(final().statement, /COALESCE\(completed_percent, 0\) < 100/, 'a row already done at 50% is finalized too');
});

// C47-CUJ-B-BUG-17 (REQ-781, REQ-789): the currency the launch sent is a property of the run, read from the server by every reader.
test('the run list carries the currency the run was launched with, for a starting run and for a run that wrote its row; an older run has none', async () => {
  S.reset({ notebookPresent: true, runStates: { 708: 'RUNNING' }, sessionList: [{ session_id: '6001', business_name: 'Beta', completed_percent: 100, create_at: '2026-11-01T09:00:00Z', business_runs: 1, business_rank: 1 }] });
  S.state.nextRunId = 708;
  const body = runParams('7008');
  body.params.currency = 'aed';
  assert.equal((await S.request('POST', '/api/run', { person: 'launcher@example.com', body })).status, 200);
  assert.equal(S.state.launches[0].currency, 'AED');
  assert.deepEqual((await list('other@example.com')).map((s) => [s.session_id, s.run_currency]), [['7008', 'AED'], ['6001', undefined]]);
  S.state.sessionList.unshift({ session_id: '7008', business_name: 'Acme', completed_percent: 3, create_at: '2026-11-02T10:01:00Z', business_runs: 1, business_rank: 1 });
  assert.equal((await list('other@example.com')).find((s) => s.session_id === '7008').run_currency, 'AED');
});

// C47-CUJ-B-BUG-21 (REQ-781, REQ-790): a run launched before the ledger held a currency answers with the currency its Discover job was launched with.
test('C47-CUJ-B-BUG-21: an older run with no ledger currency gets run_currency from its job parameters; a Jobs error leaves it absent and the list still answers', async () => {
  const wide = (id) => ({ session_id: id, business_name: 'Old', completed_percent: 100, create_at: '2026-11-01T09:00:00Z', business_runs: 1, business_rank: 1 });
  S.reset({ notebookPresent: true, runStates: { 801: { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS', tasks: [{ task_key: 't', notebook_task: { base_parameters: { currency: 'aed' } } }] } },
    sessionList: [wide('8001')] });
  S.state.launches.push({ run_id: '801', session_id: '8001', run_type: 'discovery', opened_session: 'true', launched_by: 'launcher@example.com', inspire_database: S.APP_DB, currency: '' });
  assert.equal((await list('launcher@example.com')).find((s) => s.session_id === '8001').run_currency, 'AED');
  S.reset({ notebookPresent: true, runStates: {}, sessionList: [wide('8002')] });
  S.state.launches.push({ run_id: '802', session_id: '8002', run_type: 'discovery', opened_session: 'true', launched_by: 'launcher@example.com', inspire_database: S.APP_DB, currency: '' });
  const rows = await list('launcher@example.com');
  assert.deepEqual(rows.map((s) => [s.session_id, s.run_currency]), [['8002', undefined]]);
});
