// c37b acceptance (C36-W1b-10): a run started by match/start is recorded as a Match run plan, so GET /api/inspire/runplans lists it.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const PERSON = 'l@example.com';
const COLUMNS = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];
const DB = { inspire_database: S.APP_DB, warehouse_id: S.APP_WAREHOUSE };
const USE_CASES = [
  { input_no: 1, name: 'Forecast weekly demand', description: 'Predict units per store and week' },
  { input_no: 2, name: 'Reduce customer churn', description: '' },
];
const paramOf = (body, name) => ((body.parameters || []).find((p) => p.name === name) || {}).value;

function planStore() {
  const rows = [];
  const inserts = [];
  const hook = (sql, body) => {
    if (!/__inspire_run_plans/.test(sql)) return null;
    if (/^\s*CREATE\s+TABLE/i.test(sql)) return S.sqlResult(['ok'], [['1']]);
    if (/^\s*INSERT\s+INTO/i.test(sql)) {
      inserts.push({ sql, body });
      for (let i = 0; paramOf(body, `plan_id${i}`) !== undefined; i += 1) {
        rows.push({ plan_id: paramOf(body, `plan_id${i}`), session_id: paramOf(body, `session_id${i}`), plan_json: paramOf(body, `plan_json${i}`), status: paramOf(body, `status${i}`),
          job_run_id: null, owner: paramOf(body, `owner${i}`) ?? null, launch_json: paramOf(body, `launch_json${i}`) ?? '{}', updated_at: new Date().toISOString() });
      }
      return S.sqlResult(['num_affected_rows'], [['1']]);
    }
    if (/^\s*UPDATE\b/i.test(sql)) {
      const row = rows.find((r) => r.plan_id === paramOf(body, 'plan_id'));
      if (row) for (const key of ['status', 'job_run_id', 'launch_json']) { const v = paramOf(body, key); if (v !== undefined) row[key] = v; }
      return S.sqlResult(['num_affected_rows'], [[row ? '1' : '0']]);
    }
    if (/^\s*(SELECT|WITH)\b/i.test(sql)) return S.sqlResult(COLUMNS, rows.map((r) => COLUMNS.map((c) => r[c] ?? null)));
    return null;
  };
  return { rows, inserts, hook };
}

test('C36-W1b-10: a run started by match/start is recorded as a Match run plan and listed by GET /api/inspire/runplans for its session', async () => {
  S.reset({ notebookPresent: true });
  const db = planStore();
  S.state.sqlHook = db.hook;
  const got = await S.request('POST', '/api/inspire/match/start', { person: PERSON, body: { ...DB, business_name: 'Example Co', use_cases: USE_CASES, params: { '01_uc_metadata': 'main.sales' } } });
  assert.equal(got.status, 200, got.text);
  const sid = JSON.parse(got.text).session_id;
  assert.equal(db.inserts.length, 1, 'one run plan insert');
  assert.equal(paramOf(db.inserts[0].body, 'session_id0'), String(sid));
  assert.match(String(paramOf(db.inserts[0].body, 'plan_json0')), /"run_type":"Match"/);

  const listed = await S.request('GET', `/api/inspire/runplans?session_id=${sid}&inspire_database=${encodeURIComponent(S.APP_DB)}&warehouse_id=${encodeURIComponent(S.APP_WAREHOUSE)}`, { person: PERSON });
  assert.equal(listed.status, 200, listed.text);
  const { runs } = JSON.parse(listed.text);
  assert.equal(runs.length, 1);
  assert.equal(runs[0].session_id, String(sid));
  assert.equal(runs[0].run_type, 'Match');
  assert.equal(runs[0].business_name, 'Example Co');
});
