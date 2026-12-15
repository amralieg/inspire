const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../lib/launchLedger');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const TABLE = L.launchTableName('Main.Inspire');
const params = (st) => Object.fromEntries(st.parameters.map((p) => [p.name, [p.value, p.type]]));

test('the ledger lives in the App database and refuses a malformed one', () => {
  assert.equal(TABLE, '`Main`.`Inspire`.`__inspire_launch`');
  assert.equal(L.launchTableName('a.b.c'), null);
  assert.equal(L.launchTableName(''), null);
  assert.match(L.launchCreateSql(TABLE), /^CREATE TABLE IF NOT EXISTS `Main`\.`Inspire`\.`__inspire_launch` \(run_id BIGINT/);
});

test('a launch row stores the run, the session it opened and the person, lowercased, as typed parameters', () => {
  const st = L.launchInsertStatement(TABLE, { runId: 501, jobId: 5, runType: 'discovery', inspireDatabase: 'Main.Inspire', sessionId: '5001', openedSession: true, launchedBy: ' Person@Example.com ' });
  assert.match(st.sql, /^INSERT INTO `Main`\.`Inspire`\.`__inspire_launch` \(run_id, job_id,/);
  assert.doesNotMatch(st.sql, /Person|5001|501/, 'values travel as parameters, never in the SQL text');
  assert.deepEqual(params(st), {
    run_id: ['501', 'BIGINT'], job_id: ['5', 'BIGINT'], run_type: ['discovery', 'STRING'], inspire_database: ['main.inspire', 'STRING'],
    session_id: ['5001', 'STRING'], opened_session: ['true', 'BOOLEAN'], launched_by: ['person@example.com', 'STRING'],
    output_folder: ['', 'STRING'], output_checked: ['', 'STRING'], currency: ['', 'STRING'],
  });
  for (const checked of ['passed', 'manager']) {
    const row = params(L.launchInsertStatement(TABLE, { runId: 1, jobId: 1, outputFolder: '/Users/a/out', outputChecked: checked }));
    assert.deepEqual([row.output_folder[0], row.output_checked[0]], ['/Users/a/out', checked]);
  }
  for (const [folder, checked] of [['', 'passed'], ['/Users/a/out', 'true'], ['/Users/a/out', true], ['/Users/a/out', '']]) {
    assert.equal(params(L.launchInsertStatement(TABLE, { runId: 1, jobId: 1, outputFolder: folder, outputChecked: checked })).output_checked[0], '', `${folder} ${checked} is no check`);
  }
  assert.match(L.checkedOutputStatement('Main.Inspire').sql, /AND l\.output_checked IN \('passed', 'manager'\)$/);
  assert.equal(params(L.launchInsertStatement(TABLE, { runId: 1, jobId: 1, openedSession: false })).opened_session[0], 'false');
});

test('launcher lookups take only well-formed ids, and a session names the launch that opened it, else its earliest launch', () => {
  assert.equal(L.runLauncherStatement(TABLE, 'abc'), null);
  assert.equal(L.runLauncherStatement(TABLE, '1; DROP TABLE x'), null);
  assert.deepEqual(params(L.runLauncherStatement(TABLE, '77')), { run_id: ['77', 'BIGINT'] });
  assert.equal(L.sessionLauncherStatement(TABLE, 'main.inspire', 'x'), null);
  assert.equal(L.sessionLauncherStatement(TABLE, 'not-a-db', '5'), null);
  const st = L.sessionLauncherStatement(TABLE, 'Main.Inspire', '5001');
  assert.match(st.sql, /ORDER BY opened_session DESC, launched_at LIMIT 1$/);
  assert.equal(params(st).inspire_database[0], 'main.inspire');
  assert.equal(L.sessionKnownStatements(TABLE, 'bad', '1'), null);
  assert.match(L.sessionKnownStatements(TABLE, 'main.inspire', '5001').session.sql, /FROM `main`\.`inspire`\.`__inspire_session` WHERE session_id = :session_id/);
});

test('the launcher is the lowercased first row, or nobody', () => {
  assert.equal(L.launcherOf([{ launched_by: ' A@B.com ' }, { launched_by: 'c@d.com' }]), 'a@b.com');
  assert.equal(L.launcherOf([]), null);
  assert.equal(L.launcherOf([{ launched_by: '' }]), null);
});

const runParams = (sid) => ({ params: { '00_business_name': 'Acme', '02_inspire_database': S.APP_DB, '14_session_id': sid } });
const refused = (got) => got.status === 403 && Boolean(got.data && got.data.policy);

test('a launch records who launched it, so that person may cancel the run and delete the session it opened, and nobody else may', async () => {
  S.reset({ notebookPresent: true, managers: ['manager@example.com'] });
  const launched = await S.request('POST', '/api/run', { person: 'Launcher@Example.com', body: runParams('5001') });
  assert.equal(launched.status, 200, launched.text.slice(0, 300));
  assert.equal(launched.data.run_id, '501');
  assert.equal(launched.data.job_id, '5');
  assert.equal(launched.data.launcher_recorded, true, launched.text.slice(0, 300));
  assert.equal(S.state.launches.length, 1);
  assert.deepEqual([S.state.launches[0].launched_by, S.state.launches[0].session_id, S.state.launches[0].opened_session, S.state.launches[0].run_type],
    ['launcher@example.com', '5001', 'true', 'discovery']);
  assert.equal(refused(await S.request('POST', '/api/run/501/cancel', { person: 'launcher@example.com', body: {} })), false);
  assert.equal(refused(await S.request('POST', '/api/run/501/cancel', { person: 'other@example.com', body: {} })), true);
  const del = `/api/inspire/session?inspire_database=${S.APP_DB}&warehouse_id=${S.APP_WAREHOUSE}&session_id=5001`;
  assert.equal(refused(await S.request('DELETE', del, { person: 'launcher@example.com' })), false);
  assert.equal(refused(await S.request('DELETE', del, { person: 'other@example.com' })), true);
});

test('launching with a session id that already exists neither runs it for you nor makes you its launcher', async () => {
  S.reset({ notebookPresent: true, knownSessions: ['5002'] });
  const got = await S.request('POST', '/api/run', { person: 'taker@example.com', body: runParams('5002') });
  assert.equal(got.status, 403, got.text.slice(0, 300));
  assert.equal(S.state.launches.length, 0);
  assert.deepEqual(S.state.calls.filter((c) => c.path.startsWith('/api/2.1/jobs/')), []);
  const del = `/api/inspire/session?inspire_database=${S.APP_DB}&warehouse_id=${S.APP_WAREHOUSE}&session_id=5002`;
  assert.equal(refused(await S.request('DELETE', del, { person: 'taker@example.com' })), true);
  S.reset({ notebookPresent: true, ledgerSessions: ['5003'], sessionLaunchers: { 5003: 'owner@example.com' } });
  const again = await S.request('POST', '/api/run', { person: 'owner@example.com', body: runParams('5003') });
  assert.equal(again.status, 200, again.text.slice(0, 300));
  assert.equal(S.state.launches[0].opened_session, 'false', 'a session another launch already named is not reopened');
});

// REQ-418 (D-SL-10B, D-SL-11): the App launches for everyone, so a launch with no signed-in person still starts. Nothing is attributed to a
// person it cannot name: the launch is recorded without a launcher, and only App managers can stop it.
// REQ-593 (decided-spec sync, D-593-L7p): with no signed-in person the launch answers 401 "sign in"; it no longer starts as the App.
test('a launch with no signed-in person is refused with the sign-in answer: no job, no launch row (REQ-593)', async () => {
  S.reset({ notebookPresent: true });
  const got = await S.request('POST', '/api/run', { signedIn: false, body: runParams('5004') });
  assert.equal(got.status, 401, got.text);
  assert.equal(got.data.launcher_recorded, undefined);
  const row = S.state.calls.find((c) => /INSERT INTO .*__inspire_launch/.test(String(c.statement || c.sql || '')));
  assert.equal(row, undefined, 'no launch row is written');
  const jobCalls = S.state.calls.filter((c) => c.path.startsWith('/api/2.1/jobs/'));
  assert.deepEqual(jobCalls, [], 'no job is created');
});

test('a launch answers with the run and job ids as strings, small or past 2^53, so the App never sees one id in two types', async () => {
  S.reset({ notebookPresent: true });
  S.state.createdJobIdText = '9007199254740993';
  const big = await S.request('POST', '/api/run', { person: 'launcher@example.com', body: runParams('5002') });
  assert.equal(big.status, 200, big.text.slice(0, 300));
  assert.deepEqual([big.data.job_id, big.data.run_id], ['9007199254740993', '501']);
  assert.match(big.text, /"job_id":"9007199254740993"/, 'the id keeps every digit');
  S.reset({ notebookPresent: true });
  const small = await S.request('POST', '/api/run', { person: 'launcher@example.com', body: runParams('5003') });
  assert.deepEqual([typeof small.data.job_id, typeof small.data.run_id], ['string', 'string']);
});

test('C47-CUJ-B-BUG-17: a launch row stores the run currency, and one read returns the currency of each listed session', () => {
  assert.match(L.launchCreateSql(TABLE), /currency STRING\)$/);
  assert.deepEqual(params(L.launchInsertStatement(TABLE, { runId: 1, jobId: 1, currency: ' aed ' })).currency, ['AED', 'STRING']);
  const st = L.sessionCurrenciesStatement(TABLE, 'Main.Inspire', ['5001', '5002']);
  assert.match(st.sql, /^SELECT CAST\(session_id AS STRING\) AS session_id, currency FROM .*session_id IN \(:s0, :s1\) AND currency <> ''/);
  assert.equal(L.sessionCurrenciesStatement(TABLE, 'Main.Inspire', []), null);
});

// C65-RUNLAUNCH-SYNC: a slow workspace must not hold POST /api/run past the Apps proxy limit. The request answers 202 with a launch id,
// the launch finishes in the background, GET /api/run/launch/:id returns the answer the request would have had, and a second press joins it.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const jobCreates = () => S.state.calls.filter((c) => c.path === '/api/2.1/jobs/create');

test('a slow job create answers 202 with a launch id inside the bound, finishes on its own, and a second press starts no second run', async () => {
  process.env.INSPIRE_LAUNCH_ANSWER_MS = '200';
  try {
    S.reset({ notebookPresent: true, jobCreateDelayMs: 1500 });
    const body = runParams('5101');
    const started = Date.now();
    const first = await S.request('POST', '/api/run', { person: 'slow@example.com', body });
    assert.ok(Date.now() - started < 1200, `the request was held ${Date.now() - started} ms`);
    assert.equal(first.status, 202, first.text.slice(0, 300));
    assert.equal(first.data.state, 'starting');
    assert.match(first.data.message, /still starting your run/);
    const again = await S.request('POST', '/api/run', { person: 'slow@example.com', body });
    assert.equal(again.status, 202);
    assert.equal(again.data.launch_id, first.data.launch_id, 'the second press joins the launch that is running');
    assert.equal((await S.request('GET', `/api/run/launch/${first.data.launch_id}`, { person: 'other@example.com' })).status, 404, 'only the launcher reads it');
    let done = null;
    for (let i = 0; i < 40 && !done; i += 1) {
      const got = await S.request('GET', `/api/run/launch/${first.data.launch_id}`, { person: 'slow@example.com' });
      if (got.status !== 202) done = got;
      else await sleep(100);
    }
    assert.ok(done, 'the launch finished');
    assert.equal(done.status, 200, done.text.slice(0, 300));
    assert.equal(done.data.run_id, '501');
    assert.equal(jobCreates().length, 1, 'one job, one run');
    assert.equal(S.state.launches.length, 1, 'recorded once');
    const after = await S.request('POST', '/api/run', { person: 'slow@example.com', body });
    assert.equal(after.data.run_id, '501', 'a press after it finished returns the same run');
    assert.equal(jobCreates().length, 1);
  } finally {
    delete process.env.INSPIRE_LAUNCH_ANSWER_MS;
  }
});

// C69-DOUBLE-LAUNCH: the page makes a new session id on every press, so a launch keyed by the session id never joined a second press: two runs from one Start.
test('C69-DOUBLE-LAUNCH: two presses of Start, each with its own session id, make one run while it starts', async () => {
  process.env.INSPIRE_LAUNCH_ANSWER_MS = '200';
  try {
    S.reset({ notebookPresent: true, jobCreateDelayMs: 1000 });
    const person = 'double@example.com';
    const first = await S.request('POST', '/api/run', { person, body: runParams('5201') });
    const second = await S.request('POST', '/api/run', { person, body: runParams('5202') });
    assert.equal(first.status, 202);
    assert.equal(second.data.launch_id, first.data.launch_id, 'a press with another session id joins the launch that is running');
    let done = null;
    for (let i = 0; i < 40 && !done; i += 1) {
      const got = await S.request('GET', `/api/run/launch/${first.data.launch_id}`, { person });
      if (got.status !== 202) done = got;
      else await sleep(100);
    }
    assert.ok(done && done.status === 200, 'the launch finished');
    assert.equal(done.data.session_id, '5201', 'the joined press is told the session id the run really uses');
    const other = await S.request('POST', '/api/run', { person, body: { params: { ...runParams('5204').params, '00_business_name': 'Another Co' } } });
    assert.notEqual(other.data.launch_id, first.data.launch_id, 'a different ask is a different launch');
    assert.equal(jobCreates().length, 2, 'one job per ask, never two for one press');
  } finally {
    delete process.env.INSPIRE_LAUNCH_ANSWER_MS;
  }
});

test('a slow launch that fails ends with the plain failure on the launch id, and the same launch may be tried again', async () => {
  process.env.INSPIRE_LAUNCH_ANSWER_MS = '200';
  try {
    S.reset({ notebookPresent: true, jobCreateDelayMs: 600, createFailure: 'denied' });
    const first = await S.request('POST', '/api/run', { person: 'slow@example.com', body: runParams('5102') });
    assert.equal(first.status, 202);
    await sleep(1200);
    const got = await S.request('GET', `/api/run/launch/${first.data.launch_id}`, { person: 'slow@example.com' });
    assert.ok(got.status >= 400, got.text.slice(0, 300));
    assert.ok(got.data.error, 'the failure is in words');
    assert.equal(S.state.launches.length, 0);
    S.state.createFailure = '';
    S.state.jobCreateDelayMs = 0;
    const retry = await S.request('POST', '/api/run', { person: 'slow@example.com', body: runParams('5102') });
    assert.equal(retry.status, 200, retry.text.slice(0, 300));
  } finally {
    delete process.env.INSPIRE_LAUNCH_ANSWER_MS;
  }
});

test('a normal launch still answers 200 with the run, recorded once', async () => {
  S.reset({ notebookPresent: true });
  const got = await S.request('POST', '/api/run', { person: 'fast@example.com', body: runParams('5103') });
  assert.equal(got.status, 200, got.text.slice(0, 300));
  assert.equal(got.data.run_id, '501');
  assert.equal(S.state.launches.length, 1);
  assert.equal(jobCreates().length, 1);
});

// C67-START-SYNC-ROUTES: every other start route that waits on the workspace answers on the same board. Each case holds the workspace's job create past the answer
// bound: the request must answer 202 { state: 'starting', launch_id } inside the bound (on 98483c0e1 it waits for the workspace), a second press with the same body
// joins that launch, GET /api/run/launch/:id returns the answer the route would have had, and exactly one job is created.
async function followed(first, person) {
  let done = null;
  for (let i = 0; i < 60 && !done; i += 1) {
    const got = await S.request('GET', `/api/run/launch/${first.data.launch_id}`, { person });
    if (got.status !== 202) done = got;
    else await sleep(100);
  }
  assert.ok(done, 'the launch finished');
  return done;
}

async function slowStart(path, body, { person = 'slow@example.com', reset = {}, setup = () => {} } = {}) {
  process.env.INSPIRE_LAUNCH_ANSWER_MS = '200';
  try {
    S.reset({ notebookPresent: true, jobCreateDelayMs: 1500, ...reset });
    setup();
    const started = Date.now();
    const first = await S.request('POST', path, { person, body });
    assert.ok(Date.now() - started < 1200, `${path} was held ${Date.now() - started} ms by the workspace`);
    assert.equal(first.status, 202, first.text.slice(0, 300));
    assert.equal(first.data.state, 'starting');
    assert.ok(first.data.launch_id);
    const again = await S.request('POST', path, { person, body });
    assert.equal(again.data.launch_id, first.data.launch_id, 'the second press joins the launch that is running');
    assert.equal((await S.request('GET', `/api/run/launch/${first.data.launch_id}`, { person: 'other@example.com' })).status, 404, 'only the launcher reads it');
    const done = await followed(first, person);
    assert.equal(done.status, 200, done.text.slice(0, 300));
    assert.equal(jobCreates().length, 1, 'one job');
    return done;
  } finally {
    delete process.env.INSPIRE_LAUNCH_ANSWER_MS;
  }
}

test('C67-START-SYNC-ROUTES: plan/start answers 202 while the first run starts, and the poll returns the plan with its run', async () => {
  const PLAN = { runs: [{ run_no: 1, name: 'Sales', why: 'w', tables: [{ table: 'main.sales.orders' }] }, { run_no: 2, name: 'Ops', why: 'w', tables: [{ table: 'main.ops.shift' }] }] };
  const done = await slowStart('/api/inspire/plan/start', { inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE, business_name: 'Example Co', plan: PLAN,
    params: { '00_business_name': 'Example Co', '01_uc_metadata': 'main', '03_discovery_type': 'Standard Discovery' }, profile_id: '' });
  assert.ok(done.data.plan_id);
  assert.equal(done.data.runs[0].status, 'running');
  assert.ok(done.data.runs[0].run_id);
});

test('C67-START-SYNC-ROUTES: match/start answers 202 while the match run starts, and the poll returns the session and run', async () => {
  const done = await slowStart('/api/inspire/match/start', { inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE, business_name: 'Example Co',
    use_cases: [{ input_no: 1, name: 'Forecast demand', description: 'weekly' }], params: { '01_uc_metadata': 'main.sales' } });
  assert.ok(done.data.session_id);
  assert.ok(done.data.run_id);
});

test('C67-START-SYNC-ROUTES: match/accept answers 202 while the accept run starts, and the poll returns the run', async () => {
  const done = await slowStart('/api/inspire/match/accept', { inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE, session_id: '8804',
    params: { '00_business_name': 'Example Co', '01_uc_metadata': 'main.sales' } }, { reset: { sessionLaunchers: { 8804: 'slow@example.com' } } });
  assert.ok(done.data.run_id);
});

test('C67-START-SYNC-ROUTES: runplans/launch answers 202 while the selected run starts, and the poll returns the stored runs', async () => {
  const plan = (n) => ({ plan_version: 1, plan_id: `p-slow-${n}`, session_id: '8801', run_type: 'Discover', order: n, domain: `Dom${n}`, core_tables: [`main.dom${n}.a`], planned_at: '2026-11-28T10:00:00Z' });
  const done = await slowStart('/api/inspire/runplans/launch', { inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE,
    params: { '00_business_name': 'Example Co', '15_operation': 'Discover Use Cases' }, runs: [{ selected: true, plan: plan(1) }] });
  assert.ok(done.data);
});

test('C67-START-SYNC-ROUTES: runplans/start answers 202 while the queued run launches, and the poll returns its status', async () => {
  const COLUMNS = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];
  const rows = [];
  const value = (body, name) => ((body.parameters || []).find((p) => p.name === name) || {}).value;
  const hook = (sql, body) => {
    if (!/__inspire_run_plans/.test(sql)) return null;
    if (/^\s*CREATE\s+TABLE/i.test(sql)) return S.sqlResult(['ok'], [['1']]);
    if (/^\s*INSERT\s+INTO/i.test(sql)) {
      for (let i = 0; value(body, `plan_id${i}`) !== undefined; i += 1) {
        rows.push({ plan_id: value(body, `plan_id${i}`), session_id: value(body, `session_id${i}`), plan_json: value(body, `plan_json${i}`), status: value(body, `status${i}`), job_run_id: null,
          owner: value(body, `owner${i}`) ?? null, launch_json: value(body, `launch_json${i}`) ?? '{}', updated_at: new Date().toISOString() });
      }
      return S.sqlResult(['num_affected_rows'], [['1']]);
    }
    if (/^\s*UPDATE\b/i.test(sql)) {
      const row = rows.find((r) => r.plan_id === value(body, 'plan_id'));
      for (const key of ['status', 'job_run_id', 'launch_json']) if (row && value(body, key) !== undefined) row[key] = value(body, key);
      if (row) row.updated_at = new Date().toISOString();
      return S.sqlResult(['num_affected_rows'], [[row ? '1' : '0']]);
    }
    if (/^\s*(SELECT|WITH)\b/i.test(sql)) return S.sqlResult(COLUMNS, rows.map((r) => COLUMNS.map((c) => r[c] ?? null)));
    return null;
  };
  const person = 'slow@example.com';
  S.reset({ notebookPresent: true });
  S.state.sqlHook = hook;
  const plan = { plan_version: 1, plan_id: 'p-slow-start', session_id: '8803', run_type: 'Discover', order: 1, domain: 'Dom1', core_tables: ['main.dom1.a'], planned_at: '2026-11-28T10:00:00Z' };
  const stored = await S.request('POST', '/api/inspire/runplans/launch', { person, body: { inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE,
    params: { '00_business_name': 'Example Co', '15_operation': 'Discover Use Cases' }, runs: [{ selected: false, plan }] } });
  assert.equal(stored.status, 200, stored.text.slice(0, 300));
  assert.equal(jobCreates().length, 0, 'a deferred run starts nothing');
  const planId = rows[0].plan_id;
  const done = await slowStart('/api/inspire/runplans/start', { inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE, plan_id: planId, session_id: '8803' }, { person, reset: { notebookPresent: true }, setup: () => { S.state.sqlHook = hook; } });
  assert.equal(done.data.plan_id, planId);
  assert.equal(done.data.status, 'running');
});

test('C67-START-SYNC-ROUTES: demo-data/start answers 202 while the pipeline job starts, and the poll returns the run', async () => {
  const done = await slowStart('/api/demo-data/start', { business_name: 'Example Co', description: 'a small bakery chain', inspire_database: S.APP_DB, session_id: '8802' },
    { person: 'boss@example.com', reset: { managers: ['boss@example.com'], importOk: true, folders: { '/Shared': { writers: '*' } } } });
  assert.equal(done.data.ok, true);
  assert.ok(done.data.inspire_run_id);
});

// The Implement routes run on their own fake workspace (support/implementApp), with the launch board's one follow route mounted as the App mounts it.
const http = require('node:http');
const IA = require('./support/implementApp');
const LB = require('../lib/launchBoard');
const DB = { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42' };
const SPEC = { use_case_id: 'N01-U01', use_case_name: 'Predict churn', config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' }, outputs: { dashboard: true, inspire_url: 'https://inspire.example.com' } };
const SPEC_ROUTES = [
  ['implement/submit', '/api/inspire/implement/submit', { ...DB, spec: SPEC }],
  ['generate-genie', '/api/inspire/generate-genie', { ...DB, use_case_ids: ['N01-U01'], notebook_path: '/Shared/nb' }],
];

for (const [name, route, body] of SPEC_ROUTES) {
  test(`C67-START-SYNC-ROUTES: ${name} answers 202 while the build job starts, a second press joins it, and the poll returns the run`, async () => {
    process.env.INSPIRE_LAUNCH_ANSWER_MS = '200';
    const { app, jobs } = IA.makeApp({ triggerDelayMs: 1500 }, { mount: (a) => a.get('/api/run/launch/:launchId', LB.follow) });
    const srv = await IA.listen(app);
    // serverApp replaces the global fetch with its fake workspace, so these calls go over node:http.
    const send = (path, method = 'POST') => new Promise((resolve, reject) => {
      const req = http.request(srv.url + path, { method, headers: { 'Content-Type': 'application/json' } }, (res) => {
        let text = '';
        res.on('data', (c) => { text += c; });
        res.on('end', () => resolve({ status: res.statusCode, data: JSON.parse(text) }));
      });
      req.on('error', reject);
      req.end(method === 'POST' ? JSON.stringify(body) : undefined);
    });
    try {
      const started = Date.now();
      const first = await send(route);
      assert.ok(Date.now() - started < 1200, `${route} was held ${Date.now() - started} ms by the workspace`);
      assert.equal(first.status, 202, JSON.stringify(first.data).slice(0, 300));
      assert.equal(first.data.state, 'starting');
      assert.equal((await send(route)).data.launch_id, first.data.launch_id, 'the second press joins the launch that is running');
      let done = null;
      for (let i = 0; i < 60 && !done; i += 1) {
        const got = await send(`/api/run/launch/${first.data.launch_id}`, 'GET');
        if (got.status !== 202) done = got;
        else await sleep(100);
      }
      assert.ok(done, 'the launch finished');
      assert.equal(done.status, 200, JSON.stringify(done.data).slice(0, 300));
      assert.equal(String(done.data.run_id), '99');
      assert.equal(jobs.length, 1, 'one build job');
    } finally {
      delete process.env.INSPIRE_LAUNCH_ANSWER_MS;
      await srv.close();
    }
  });
}

// C67-START-SYNC-ROUTES: every start route answers inside the 3000 ms bar, whatever the workspace does.
const LBoard = require('../lib/launchBoard');
const fakeRes = () => { const r = { code: 200, body: null, status(c) { r.code = c; return r; }, json(b) { r.body = b; return r; } }; return r; };
const routeOf = (handler) => LBoard.answeredRoute(LBoard.createLaunchBoard(), { ownerOf: () => 'p', keyOf: () => 'k' }, handler);

test('C67-START-SYNC-ROUTES: the default answer bound is under 3000 ms and a 5 s dependency still gets a 202 under it', async () => {
  assert.ok(LBoard.answerMs({}) < 3000, `bound ${LBoard.answerMs({})} ms`);
  const res = fakeRes();
  const started = Date.now();
  await routeOf(async (req, out) => { await sleep(5000); out.status(200).json({ ok: true }); })({}, res);
  const took = Date.now() - started;
  assert.ok(took < 3000, `answered after ${took} ms`);
  assert.equal(res.code, 202);
  assert.equal(res.body.state, 'starting');
});

test('C67-START-SYNC-ROUTES: a real failure inside the bound is still reported, as a 500 with its message', async () => {
  const res = fakeRes();
  await routeOf(async () => { throw new Error('warehouse refused'); })({}, res);
  assert.equal(res.code, 500);
  assert.match(res.body.error, /warehouse refused/);
  const refused = fakeRes();
  await routeOf(async (req, out) => { out.status(403).json({ error: 'no access' }); })({}, refused);
  assert.equal(refused.code, 403);
  assert.equal(refused.body.error, 'no access');
});

// C67-START-SYNC-ROUTES: only the runplans routes are held to the 3000 ms bar; a build submit or the run launch (3 s profile-link wait) keeps the 8 s answer.
test('C67-START-SYNC-ROUTES: a route that is not held to the bar still waits for a 3.2 s launch and answers it, while the runplans bound answers 202', async () => {
  const slow = async (req, out) => { await sleep(3200); out.status(200).json({ ok: true }); };
  const longRes = fakeRes();
  await LBoard.answeredRoute(LBoard.createLaunchBoard(), { ownerOf: () => 'p', keyOf: () => 'k', answerFor: LBoard.LAUNCH_LONG_ANSWER_MS }, slow)({}, longRes);
  assert.equal(longRes.code, 200, 'the long bound waits for the launch');
  const bar = fakeRes();
  await LBoard.answeredRoute(LBoard.createLaunchBoard(), { ownerOf: () => 'p', keyOf: () => 'k', answerFor: LBoard.LAUNCH_ANSWER_MS }, slow)({}, bar);
  assert.equal(bar.code, 202);
  assert.ok(LBoard.LAUNCH_LONG_ANSWER_MS > 3000 && LBoard.answerMs({}, LBoard.LAUNCH_LONG_ANSWER_MS) === LBoard.LAUNCH_LONG_ANSWER_MS);
  assert.equal(LBoard.answerMs({ INSPIRE_LAUNCH_ANSWER_MS: '60000' }, LBoard.LAUNCH_ANSWER_MS), 60000, 'the env override beats both bounds');
});
