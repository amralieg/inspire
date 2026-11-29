// d13 acceptance (REQ-587 T-587-UI-09): real progress per run from the plan's __inspire_step rows (result_json.plan_id), not the Jobs API state_message.
// Written before the fix; never edited after.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const PERSON = 'l@example.com';
const RUN_COLUMNS = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];
const STEP_COLUMNS = ['step_id', 'session_id', 'stage_name', 'status', 'plan_id', 'last_updated'];
const planOf = (n, session = '5001') => ({ plan_version: 1, plan_id: `p-${n}`, session_id: session, run_type: 'Discover', order: n, domain: `Dom${n}`, core_tables: [`main.dom${n}.a`], planned_at: '2026-11-28T10:00:00Z' });
const runRow = (n, extra = {}) => ({ plan_id: `p-${n}`, session_id: '5001', plan_json: JSON.stringify(planOf(n)), status: 'running', job_run_id: String(800 + n), owner: PERSON, launch_json: '{}', updated_at: '2026-11-28T10:00:00Z', ...extra });
const step = (plan, id, stage, status, at) => ({ step_id: id, session_id: '5001', stage_name: stage, status, plan_id: plan, last_updated: `2026-11-28T10:${at}:00Z` });

function fakeDeps({ runs, steps, runStates = {} }) {
  const statements = [];
  const deps = {
    executeSql: async (_h, _t, _w, statement) => {
      statements.push(statement);
      if (/__inspire_run_plans/.test(statement)) return S.sqlResult(RUN_COLUMNS, runs.map((r) => RUN_COLUMNS.map((c) => r[c] ?? null)));
      if (/__inspire_step/.test(statement)) return S.sqlResult(STEP_COLUMNS, steps.map((r) => STEP_COLUMNS.map((c) => r[c] ?? null)));
      return S.sqlResult(['table_schema', 'table_name'], []);
    },
    sqlResultToObjects: (r) => {
      const cols = r.manifest.schema.columns.map((c) => c.name);
      return (r.result.data_array || []).map((vals) => Object.fromEntries(cols.map((c, i) => [c, vals[i]])));
    },
    ensureTableColumns: async () => {},
    launchRun: async () => ({ status: 200, body: { run_id: '1' } }),
    readRun: async (_req, id) => ({ ok: true, status: 200, data: { state: runStates[id] || { life_cycle_state: 'RUNNING' } } }),
    cancelRun: async () => ({ ok: true }),
    now: () => new Date('2026-11-28T10:30:00Z'),
  };
  return { deps, statements };
}
const CTX = () => ({ inspireDatabase: S.APP_DB, warehouseId: S.APP_WAREHOUSE, owner: PERSON, reqFor: () => ({ headers: {} }) });
const list = (f) => require('../lib/runPlans').createRunPlans(f.deps).list(CTX());

test('T-587-UI-09 d13-1: two plans interleaved in one session each get their own stage progress, from one step read (must-fail on the base)', async () => {
  const f = fakeDeps({
    runs: [runRow(1), runRow(2), runRow(3)],
    steps: [
      step('p-1', 's1', 'Discover', 'ended_success', '01'), step('p-2', 's1', 'Discover', 'running', '02'),
      step('p-1', 's2', 'Discover', 'running', '03'), step('p-1', 's2', 'Discover', 'ended_success', '05'), // the later row of s2 wins
      step('p-1', 's3', 'Score', 'ended_success', '06'), step('p-1', 's4', 'Score', 'running', '07'),
      step('p-2', 's9', 'Value', 'ended_warning', '08'), // overlapping step ids across plans stay apart
    ],
  });
  const got = await list(f);
  assert.deepEqual([got[0].progress.done, got[0].progress.total, got[0].progress.percent], [1, 2, 50], 'p-1: Discover done, Score still running');
  assert.deepEqual([got[1].progress.done, got[1].progress.total, got[1].progress.percent], [1, 2, 50], 'p-2: Value done, Discover running');
  assert.equal(got[0].progress.life_cycle_state, 'RUNNING');
  assert.equal(f.statements.filter((s) => /__inspire_step/.test(s)).length, 1, 'one step read for every plan of the session');
});

test('T-587-UI-09 d13-2: a run with no step rows shows 0 of 0 and 0 percent, never a fake percent (must-fail on the base)', async () => {
  const f = fakeDeps({ runs: [runRow(1)], steps: [], runStates: { 801: { life_cycle_state: 'RUNNING', state_message: 'Labelling 3 of 10 tables' } } });
  const got = await list(f);
  assert.deepEqual([got[0].progress.done, got[0].progress.total, got[0].progress.percent], [0, 0, 0]);
});

test('T-587-UI-09 d13-3: the state_message "n of N" parse is gone (must-fail on the base)', async () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'lib', 'runPlans.js'), 'utf8');
  assert.ok(!/progressOfMessage/.test(src), 'progressOfMessage is deleted');
  assert.ok(!/\\d\+\)\\s\+of/.test(src), 'no "n of N" regex');
  const shared = fs.existsSync(path.join(__dirname, '..', '..', 'shared', 'stageProgress.mjs'));
  assert.ok(shared, 'the stage math lives in app/shared/stageProgress.mjs, one implementation for both sides');
});
