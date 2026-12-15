// REQ-188 gaps: a launch whose session check cannot read the launch record answers 503 (never a permanent "already exists" refusal),
// and a run whose launch record cannot be written is never left running with nobody able to cancel it.
const test = require('node:test');
const assert = require('node:assert/strict');
const { fakeWorkspace, startInspire } = require('./support/serverProcess');
const { LAUNCH_PARAMS, LAUNCH_ENV, PERSON_HEADERS, OUTPUT_FOLDERS, launchWorkspaceAnswer, statementOf } = require('./support/launchWorkspace');

const SESSION_PARAMS = { ...LAUNCH_PARAMS, '14_session_id': '1001' };
const RECORD_WRITE_FAILED = 'go/inspire started run 99 but could not record it, so Cancel and Run again may refuse it';

async function launch(answer, { env = {}, params = LAUNCH_PARAMS } = {}) {
  const workspace = await fakeWorkspace(answer, { folders: OUTPUT_FOLDERS });
  const inspire = await startInspire({ ...LAUNCH_ENV, DATABRICKS_HOST: workspace.url, ...env });
  try {
    const resp = await fetch(`${inspire.url}/api/run`, { method: 'POST', headers: PERSON_HEADERS, body: JSON.stringify({ params }) });
    return { status: resp.status, body: await resp.json(), calls: workspace.calls };
  } finally {
    await inspire.stop();
    await workspace.close();
  }
}

const submitted = (calls) => calls.filter((c) => c.path === '/api/2.1/jobs/run-now').length;
const cancels = (calls) => calls.filter((c) => c.path === '/api/2.1/jobs/runs/cancel');

test('(1) an existing session whose launch record cannot be read answers 503 "try again" and submits nothing (fail-pre: 403 "already exists and go/inspire has no record of who launched it")', async () => {
  const got = await launch(launchWorkspaceAnswer({ ledgerFails: true }), { params: SESSION_PARAMS });
  assert.equal(got.status, 503, JSON.stringify(got.body));
  assert.match(got.body.error, /^go\/inspire could not read the launch record of session 1001 just now \(.+\), so it cannot tell whether this may be launched; try again$/);
  assert.doesNotMatch(got.body.error, /already exists|no record of who launched/);
  assert.equal(submitted(got.calls), 0, 'no run is submitted when the check cannot read');
});

test('(2a) a launch record that cannot be written twice stops the run and answers 503, so no unrecorded run stays (fail-pre: 200 with the run left running and unrecorded)', async () => {
  const got = await launch(launchWorkspaceAnswer({ insertFails: true }));
  assert.equal(got.status, 503, JSON.stringify(got.body));
  assert.equal(got.body.error, 'go/inspire could not record run 99, so it asked Databricks to stop the run. Start it again.');
  assert.equal(submitted(got.calls), 1, 'the run was submitted');
  const stop = cancels(got.calls);
  assert.equal(stop.length, 1, 'the run is asked to stop');
  assert.deepEqual(stop[0].body, { run_id: 99 });
  assert.equal(got.calls.filter((c) => c.path === '/api/2.0/sql/statements' && /^INSERT INTO .*__inspire_launch/.test(statementOf(c))).length, 2, 'the write is retried once');
});

test('(2b) when the stop is refused too, the launch answers 200 with a warning that names the run (fail-pre: no warning at all)', async () => {
  const got = await launch(launchWorkspaceAnswer({ insertFails: true, cancelStatus: 500 }));
  assert.equal(got.status, 200, JSON.stringify(got.body));
  assert.equal(String(got.body.run_id), '99');
  assert.equal(got.body.launcher_recorded, false);
  assert.ok((got.body.warnings || []).includes(RECORD_WRITE_FAILED), `warnings: ${JSON.stringify(got.body.warnings)}`);
  assert.equal(cancels(got.calls).length, 1, 'the stop was attempted');
});

test('must-exclude: with no App database configured, nothing is recorded by design and no run is stopped (the stop is only for a failed write)', async () => {
  const got = await launch(launchWorkspaceAnswer(), { env: { INSPIRE_DATABASE: '' } });
  assert.equal(got.status, 200, JSON.stringify(got.body));
  assert.equal(got.body.launcher_recorded, false);
  assert.equal(cancels(got.calls).length, 0, 'a missing database is not a failed write');
});

// C77-RUN-GET-403-WALKSP: GET /api/run/:id answers only runs in the launch record, so every site that starts a run job records it.
// Sites: triggerInspireNotebookJob (cases 2a/2b above), the demo data pipeline, and the Implement re-run.
test('(3) the demo data pipeline records its run through recordLaunchOrStop and surfaces a warning (fail-pre: the run is never recorded, so GET /api/run/:id answers 403)', async () => {
  const { triggerDemoDataPipeline } = require('../lib/demoDataPipeline');
  const fetcher = async (host, token, url) => {
    if (url === '/api/2.0/clusters/list') return { ok: true, json: async () => ({ clusters: [] }) };
    if (url === '/api/2.1/jobs/create') return { ok: true, json: async () => ({ job_id: 7 }) };
    if (url === '/api/2.1/jobs/run-now') return { ok: true, json: async () => ({ run_id: 9 }) };
    return { ok: true, json: async () => ({}) };
  };
  const seen = [];
  const out = await triggerDemoDataPipeline(fetcher, () => 'https://h/run', 'https://h', 'app-token', {
    description: 'A retailer with stores', businessName: 'Acme Retail', inspireDatabase: 'main._inspire', sessionId: '2001', cluster_id: '',
    resolveWorkspaceNotebookObjectPath: async (host, token, p) => p, notebookPath: '/Shared/x/dbx_inspire_ai_agent', launchedBy: 'pat.lee',
    recordLaunchOrStop: async (host, token, record, cancelToken) => { seen.push({ record, token, cancelToken }); return { recorded: false, warning: 'could not record' }; },
  });
  assert.equal(seen.length, 1, 'the run is recorded once');
  assert.deepEqual(seen[0].record, { runId: 9, jobId: 7, runType: 'demo_pipeline', inspireDatabase: 'main._inspire', sessionId: '2001', openedSession: false, launchedBy: 'pat.lee' });
  assert.equal(seen[0].token, 'app-token');
  assert.equal(seen[0].cancelToken, 'app-token', 'the credential that submitted the run stops it');
  assert.deepEqual(out.warnings, ['could not record']);
  assert.equal(out.launcher_recorded, false);
});

test('(4) the Implement re-run records its run through recordLaunchOrStop (fail-pre: no record, so GET /api/run/:id answers 403)', async () => {
  const { makeApp, listen } = require('./support/implementApp');
  const made = makeApp({ history: [{ spec_version: 2, status: 'ready', use_case_id: 'N01-U01', job_id: 77, spec_json: '{}', genie_widgets: '[]' }], job: { job_id: 77, settings: { name: 'j', tasks: [] } } });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/rerun?inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"overrides":{}}' });
    const body = await resp.json();
    assert.equal(resp.status, 200, JSON.stringify(body));
    assert.equal(made.recordedLaunches.length, 1, 'the re-run is recorded once');
    const { record, token, cancelToken } = made.recordedLaunches[0];
    assert.deepEqual({ runId: record.runId, jobId: record.jobId, runType: record.runType, inspireDatabase: record.inspireDatabase, sessionId: record.sessionId }, { runId: 501, jobId: 77, runType: 'implement', inspireDatabase: 'main.inspire', sessionId: '42' });
    assert.equal(token, cancelToken);
    assert.equal(body.launcher_recorded, true);
  } finally {
    await srv.close();
  }
});
