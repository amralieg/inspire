// c47 CUJ-A32: the planner names every run "pending-<n>", so a person's second plan had the same plan_id as the first and
// start/defer/cancel acted on the first plan's row. The launch gives each plan's runs ids of their own session.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const PERSON = 'l@example.com';
const COLUMNS = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];
const paramOf = (body, name) => ((body.parameters || []).find((p) => p.name === name) || {}).value;

function store() {
  const rows = [];
  const hook = (sql, body) => {
    if (!/__inspire_run_plans/.test(sql)) return null;
    if (/^\s*CREATE\s+TABLE/i.test(sql)) return S.sqlResult(['ok'], [['1']]);
    if (/^\s*INSERT\s+INTO/i.test(sql)) {
      for (let i = 0; paramOf(body, `plan_id${i}`) !== undefined; i += 1) {
        rows.push({ plan_id: paramOf(body, `plan_id${i}`), session_id: paramOf(body, `session_id${i}`), plan_json: paramOf(body, `plan_json${i}`), status: paramOf(body, `status${i}`),
          job_run_id: null, owner: paramOf(body, `owner${i}`), launch_json: paramOf(body, `launch_json${i}`) ?? '{}', updated_at: new Date().toISOString() });
      }
      return S.sqlResult(['num_affected_rows'], [['1']]);
    }
    if (/^\s*UPDATE\b/i.test(sql)) {
      const row = rows.find((r) => r.plan_id === paramOf(body, 'plan_id') && r.session_id === paramOf(body, 'session_id'));
      if (row) for (const key of ['status', 'job_run_id', 'launch_json']) { const v = paramOf(body, key); if (v !== undefined) row[key] = v; }
      return S.sqlResult(['num_affected_rows'], [[row ? '1' : '0']]);
    }
    if (/^\s*(SELECT|WITH)\b/i.test(sql)) return S.sqlResult(COLUMNS, rows.map((r) => COLUMNS.map((c) => r[c] ?? null)));
    return null;
  };
  return { rows, hook };
}
const launchBody = () => ({
  inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE,
  params: { '00_business_name': 'Example Co', '03_discovery_type': 'Standard Discovery', '15_operation': 'Discover Use Cases' },
  runs: [1, 2].map((n) => ({ selected: false, plan: { plan_version: 1, plan_id: `pending-${n}`, session_id: 'pending', run_type: 'Discover', order: n, domain: `Dom${n}`, core_tables: [`main.dom${n}.a`], planned_at: '2026-11-28T10:00:00Z' } })),
});

test('REQ-587a: two launched plans of one person get distinct plan ids, and cancel on the second plan\'s run leaves the first plan\'s row alone', async () => {
  S.reset({ managers: [PERSON], notebookPresent: true, notebookObjects: ['/Shared/inspire-test-app/dbx_inspire_ai_agent'] });
  const db = store();
  S.state.sqlHook = db.hook;
  const first = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, body: launchBody() });
  const second = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, body: launchBody() });
  assert.equal(first.status, 200, first.text);
  assert.equal(second.status, 200, second.text);
  assert.equal(new Set(db.rows.map((r) => r.plan_id)).size, 4, 'four runs, four plan ids');
  const target = db.rows.find((r) => r.session_id === second.data.session_id && r.plan_id.endsWith('-1'));
  const got = await S.request('POST', '/api/inspire/runplans/cancel', { person: PERSON, body: { inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE, planId: target.plan_id } });
  assert.equal(got.status, 200, got.text);
  assert.deepEqual(db.rows.map((r) => `${r.session_id === second.data.session_id ? 2 : 1}:${r.plan_id.slice(-1)}:${r.status}`).sort(), ['1:1:deferred', '1:2:deferred', '2:1:cancelled', '2:2:deferred']);
});

// The wizard's real body (RunsPlanStep.jsx, runPlanner.js): plan_id "pending-<domain-slug>", and the draft's own session id when it has one.
const wizardBody = (sessionId) => ({
  ...launchBody(),
  runs: ['commerce-sales-transactions', 'transportation-passenger-travel'].map((slug, n) => ({ selected: false, plan: { plan_version: 1, plan_id: `pending-${slug}`, session_id: sessionId, run_type: 'Discover', order: n + 1, domain: slug.split('-')[0], core_tables: [`main.d${n}.a`], planned_at: '2026-11-28T10:00:00Z' } })),
});

test('REQ-587/804/648: a launch restamps "pending-<domain>" ids whatever session id the client sent, and start/defer/cancel act on the second session\'s row', async () => {
  S.reset({ managers: [PERSON], notebookPresent: true, notebookObjects: ['/Shared/inspire-test-app/dbx_inspire_ai_agent'] });
  const db = store();
  S.state.sqlHook = db.hook;
  const first = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, body: wizardBody('') });
  const second = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, body: wizardBody('1779') });
  assert.equal(first.status, 200, first.text);
  assert.equal(second.status, 200, second.text);
  assert.ok(db.rows.every((r) => !r.plan_id.startsWith('pending-')), 'no plan id keeps the pending- prefix');
  assert.equal(new Set(db.rows.map((r) => r.plan_id)).size, 4, 'four runs, four plan ids');
  const target = db.rows.find((r) => r.session_id === second.data.session_id && r.plan_id.endsWith('-commerce-sales-transactions'));
  const base = { inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE, planId: target.plan_id };
  const got = await S.request('POST', '/api/inspire/runplans/cancel', { person: PERSON, body: base });
  assert.equal(got.status, 200, got.text);
  assert.deepEqual(db.rows.map((r) => `${r.session_id === second.data.session_id ? 2 : 1}:${r.status}`).sort(), ['1:deferred', '1:deferred', '2:cancelled', '2:deferred']);
});

test('REQ-648: an old row with the same plan_id in an older session is skipped when the request names the session', async () => {
  S.reset({ managers: [PERSON], notebookPresent: true, notebookObjects: ['/Shared/inspire-test-app/dbx_inspire_ai_agent'] });
  const db = store();
  S.state.sqlHook = db.hook;
  const plan = (session_id) => JSON.stringify({ plan_version: 1, plan_id: 'pending-x', session_id, run_type: 'Discover', order: 1, domain: 'x', core_tables: ['main.d.a'], planned_at: '2026-11-28T10:00:00Z' });
  for (const [session_id, status] of [['100', 'done'], ['200', 'deferred']]) db.rows.push({ plan_id: 'pending-x', session_id, plan_json: plan(session_id), status, job_run_id: null, owner: PERSON, launch_json: '{}', updated_at: new Date().toISOString() });
  const body = { inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE, plan_id: 'pending-x' };
  const old = await S.request('POST', '/api/inspire/runplans/start', { person: PERSON, body });
  assert.equal(old.status, 409, 'plan_id alone still finds the first row (old clients)');
  const got = await S.request('POST', '/api/inspire/runplans/defer', { person: PERSON, body: { ...body, session_id: '200' } });
  assert.equal(got.status, 409, 'the 200 row is deferred, so defer is refused for that row, not the done one');
  assert.match(got.text, /is deferred/);
});

test('D-C166-11 Low 4: a run planned under the no-person-grants header stays held when a later request without the header starts it', async () => {
  const aclWrites = () => S.state.calls.filter((c) => /\/permissions\//.test(c.path) && c.method !== 'GET').map((c) => `${c.method} ${c.path}`);
  const plannedThenStarted = async (headers) => {
    S.reset({ managers: [PERSON], notebookPresent: true, notebookObjects: ['/Shared/inspire-test-app/dbx_inspire_ai_agent'] });
    const db = store();
    S.state.sqlHook = db.hook;
    const planned = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, headers, body: launchBody() });
    assert.equal(planned.status, 200, planned.text);
    const target = db.rows.find((r) => r.plan_id.endsWith('-1'));
    S.state.calls.length = 0;
    const started = await S.request('POST', '/api/inspire/runplans/start', { person: PERSON, body: { inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE, plan_id: target.plan_id, session_id: target.session_id } });
    assert.equal(started.status, 200, started.text);
    return { writes: aclWrites(), launched: S.state.calls.some((c) => c.path === '/api/2.1/jobs/run-now') };
  };
  const control = await plannedThenStarted({});
  assert.ok(control.launched && control.writes.length > 0, `the control start launches and shares: ${JSON.stringify(control)}`);
  const held = await plannedThenStarted({ 'X-Inspire-No-Person-Grants': '1' });
  assert.deepEqual(held, { writes: [], launched: true });
});
