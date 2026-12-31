// REQ-1217 (C67-START-SYNC-ROUTES): POST /api/inspire/runplans/launch must not hold the page past the Apps proxy limit when the workspace is slow.
// It answers 202 starting with a launch id inside the bound, a second press joins that launch (one job, not two), and the launch id's own answer is the plan the request would have had.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const PERSON = 'slowplan@example.com';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const plan = (n) => ({ plan_version: 1, plan_id: `p1217-${n}`, session_id: '7001', run_type: 'Discover', order: n, domain: `Dom${n}`, core_tables: [`main.dom${n}.a`, `main.dom${n}.b`], planned_at: '2026-12-15T10:00:00Z' });
const body = () => ({
  inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE,
  params: { '00_business_name': 'Example Co', '03_discovery_type': 'Standard Discovery', '15_operation': 'Discover Use Cases', '08_generation_instructions': 'Keep it short' },
  runs: [{ selected: true, plan: plan(1) }],
});
const memoryStore = () => {
  const rows = [];
  const named = (b, k) => ((b.parameters || []).find((p) => p.name === k) || {}).value;
  S.state.sqlHook = (sql, b) => {
    if (!/__inspire_run_plans/.test(sql)) return null;
    if (/^\s*CREATE\s+TABLE/i.test(sql)) return S.sqlResult(['ok'], [['1']]);
    if (/^\s*INSERT\s+INTO/i.test(sql)) {
      for (let i = 0; named(b, `plan_id${i}`) !== undefined; i += 1) rows.push({ plan_id: named(b, `plan_id${i}`), session_id: named(b, `session_id${i}`), plan_json: named(b, `plan_json${i}`), status: named(b, `status${i}`), job_run_id: null, owner: named(b, `owner${i}`) ?? null, launch_json: named(b, `launch_json${i}`) ?? '{}', updated_at: new Date().toISOString() });
      return S.sqlResult(['num_affected_rows'], [['1']]);
    }
    if (/^\s*UPDATE\b/i.test(sql)) {
      const row = rows.find((r) => r.plan_id === named(b, 'plan_id'));
      if (row) for (const k of ['status', 'job_run_id', 'launch_json']) { const v = named(b, k); if (v !== undefined) row[k] = v; }
      return S.sqlResult(['num_affected_rows'], [[row ? '1' : '0']]);
    }
    if (/^\s*(SELECT|WITH)\b/i.test(sql)) {
      const cols = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];
      return S.sqlResult(cols, rows.map((r) => cols.map((c) => r[c] ?? null)));
    }
    return null;
  };
};

test('REQ-1217: a slow runplans/launch answers 202 starting inside the bound, a second press joins it (one job), and the launch id returns the finished plan', async () => {
  process.env.INSPIRE_LAUNCH_ANSWER_MS = '200';
  try {
    S.reset({ managers: [PERSON], notebookPresent: true, notebookObjects: ['/Shared/inspire-test-app/dbx_inspire_ai_agent'], jobCreateDelayMs: 1500 });
    memoryStore();
    await S.startServer();
    const started = Date.now();
    const first = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, body: body() });
    assert.ok(Date.now() - started < 1200, `the request was held ${Date.now() - started} ms`);
    assert.equal(first.status, 202, first.text.slice(0, 300));
    assert.equal(first.data.state, 'starting');
    assert.ok(first.data.launch_id, 'the answer names its launch');
    const again = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, body: body() });
    assert.equal(again.status, 202);
    assert.equal(again.data.launch_id, first.data.launch_id, 'the second press joins the launch that is running');
    assert.equal((await S.request('GET', `/api/run/launch/${first.data.launch_id}`, { person: 'other@example.com' })).status, 404, 'only the launcher reads it');
    let done = null;
    for (let i = 0; i < 60 && !done; i += 1) {
      const got = await S.request('GET', `/api/run/launch/${first.data.launch_id}`, { person: PERSON });
      if (got.status !== 202) done = got; else await sleep(100);
    }
    assert.ok(done, 'the launch finished');
    assert.equal(done.status, 200, done.text.slice(0, 300));
    assert.ok(/^\d+$/.test(String(done.data.runs[0].job_run_id)), 'the finished answer carries the run');
    assert.equal(S.state.calls.filter((c) => c.path === '/api/2.1/jobs/create').length, 1, 'one job, one run');
  } finally { delete process.env.INSPIRE_LAUNCH_ANSWER_MS; }
});

test('REQ-1217: a fast runplans/launch still answers 200 with its plan on the same request (no 202 when the workspace is quick)', async () => {
  process.env.INSPIRE_LAUNCH_ANSWER_MS = '5000';
  try {
    S.reset({ managers: [PERSON], notebookPresent: true, notebookObjects: ['/Shared/inspire-test-app/dbx_inspire_ai_agent'] });
    memoryStore();
    const got = await S.request('POST', '/api/inspire/runplans/launch', { person: PERSON, body: { ...body(), runs: [{ selected: true, plan: plan(2) }] } });
    assert.equal(got.status, 200, got.text.slice(0, 300));
    assert.ok(/^\d+$/.test(String(got.data.runs[0].job_run_id)));
  } finally { delete process.env.INSPIRE_LAUNCH_ANSWER_MS; }
});
