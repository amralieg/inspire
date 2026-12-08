// REQ-803 F6: Start run of a 1-schema (50-table) pick that became a 3-run plan answers within its budget on a slow workspace.
// Every workspace call takes a fixed time (state.fetchDelayMs). The answer comes back at the budget with the runs still queued; the launches finish
// in the background (each run starts once, none twice), and a poll never launches a run that is already being launched.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const PERSON = 'launcher@example.com';
const CATALOG = 'inspire_kinds_rc7';
const TABLES = Array.from({ length: 50 }, (_, i) => `${CATALOG}.s000.t${String(i).padStart(2, '0')}`);
const planOf = (n) => ({ plan_version: 1, plan_id: `f6-${n}`, session_id: 'pending', run_type: 'Discover', order: n + 1, domain: `Dom${n}`,
  core_tables: TABLES.filter((_, i) => i % 3 === n), planned_at: '2026-12-07T10:00:00Z' });
const COLUMNS = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];
const paramOf = (body, name) => ((body.parameters || []).find((p) => p.name === name) || {}).value;
function store() {
  const rows = [];
  const hook = (sql, body) => {
    if (!/__inspire_run_plans/.test(sql)) return null;
    if (/^\s*CREATE\s+TABLE/i.test(sql)) return S.sqlResult(['ok'], [['1']]);
    if (/^\s*INSERT\s+INTO/i.test(sql)) {
      for (let i = 0; paramOf(body, `plan_id${i}`) !== undefined; i += 1) rows.push({ plan_id: paramOf(body, `plan_id${i}`), session_id: paramOf(body, `session_id${i}`), plan_json: paramOf(body, `plan_json${i}`),
        status: paramOf(body, `status${i}`), job_run_id: null, owner: paramOf(body, `owner${i}`) ?? null, launch_json: paramOf(body, `launch_json${i}`) ?? '{}', updated_at: new Date().toISOString() });
      return S.sqlResult(['ok'], [['1']]);
    }
    if (/^\s*UPDATE/i.test(sql)) {
      const row = rows.find((r) => r.plan_id === paramOf(body, 'plan_id'));
      if (row) for (const key of ['status', 'job_run_id', 'launch_json']) { const v = paramOf(body, key); if (v !== undefined) row[key] = v; }
      return S.sqlResult(['ok'], [['1']]);
    }
    if (/^\s*(SELECT|WITH)\b/i.test(sql)) return S.sqlResult(COLUMNS, rows.map((r) => COLUMNS.map((c) => r[c] ?? null)));
    return null;
  };
  return { rows, hook };
}

test('REQ-803 F6: the launch of 3 runs over a 50-table schema answers within its budget on a slow workspace, then the runs start once each', async () => {
  S.reset({ managers: [PERSON], notebookPresent: true, notebookObjects: ['/Shared/inspire-test-app/dbx_inspire_ai_agent'],
    ucSchemas: { [CATALOG]: ['s000'] }, ucTables: { [`${CATALOG}.s000`]: TABLES.map((t) => t.split('.')[2]) } });
  const db = store();
  S.state.sqlHook = db.hook;
  S.state.fetchDelayMs = 150;
  process.env.INSPIRE_LAUNCH_ANSWER_MS = '1500';
  try {
    const body = { inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE,
      params: { '00_business_name': 'c47 scale f6', '03_discovery_type': 'Standard Discovery', '15_operation': 'Discover Use Cases', '01_uc_metadata': TABLES.join(',') },
      runs: [0, 1, 2].map((n) => ({ selected: true, plan: planOf(n) })) };
    await S.startServer(); // the first request loads server.js (seconds on a cold box); the budget times the launch, not that load
    const t0 = Date.now();
    const got = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, body });
    const took = Date.now() - t0;
    assert.equal(got.status, 200, got.text);
    assert.ok(took < 3000, `the launch answered in ${took} ms (budget 1500 ms + slack)`);
    assert.equal(db.rows.length, 3, 'the plan rows are stored before the answer');
    // The launches go on after the answer: both free slots end up running, the third run waits its turn.
    const deadline = Date.now() + 60000;
    while (Date.now() < deadline && db.rows.filter((r) => r.status === 'running').length < 2) await new Promise((r) => setTimeout(r, 200));
    assert.deepEqual(db.rows.map((r) => r.status), ['running', 'running', 'queued']);
    assert.equal(S.state.calls.filter((c) => c.path === '/api/2.1/jobs/run-now').length, 2, 'each run is started once');
  } finally {
    S.state.fetchDelayMs = 0;
    delete process.env.INSPIRE_LAUNCH_ANSWER_MS;
  }
});
