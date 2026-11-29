// d14 acceptance (REQ-587 small fixes 1-3). Written before the fix; never edited after.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

test('d14-1: an old __inspire_step table without event_id fails once per table, then 3 polls use the old columns directly', async () => {
  const lib = require('../lib/sqlInputs');
  const table = '`c`.`d14memo`.`__inspire_step`';
  const seen = [];
  const execute = async (sql) => {
    seen.push(sql);
    if (sql.includes('event_id')) throw new Error('[UNRESOLVED_COLUMN.WITH_SUGGESTION] A column or function parameter with name `event_id` cannot be resolved.');
    return { rows: ['ok'] };
  };
  for (let i = 0; i < 3; i += 1) await lib.queryStepRows(execute, table, '123', '');
  assert.equal(seen.filter((s) => s.includes('event_id')).length, 1, 'one failing call per table');
  assert.equal(seen.filter((s) => !s.includes('event_id')).length, 3, 'three old-column calls');
  const other = [];
  await lib.queryStepRows(async (sql) => { other.push(sql); return { rows: [] }; }, '`c`.`d14memo2`.`__inspire_step`', '123', '');
  assert.match(other[0], /event_id/, 'a different table still tries event_id');
});

test('d14-2: runProgressOf picks the row with the later event_at even when its last_updated is older', async () => {
  const { runProgressOf } = await import('../../shared/stageProgress.mjs');
  const rows = [
    { step_id: 's1', stage_name: 'A', status: 'ended_success', event_at: '2026-11-28T10:05:00Z', last_updated: '2026-11-28T10:01:00Z' },
    { step_id: 's1', stage_name: 'A', status: 'running', event_at: '2026-11-28T10:02:00Z', last_updated: '2026-11-28T10:09:00Z' },
  ];
  assert.deepEqual(runProgressOf(rows, true), { done: 1, total: 1, percent: 100 });
  const noEvent = [
    { step_id: 's1', stage_name: 'A', status: 'running', last_updated: '2026-11-28T10:01:00Z' },
    { step_id: 's1', stage_name: 'A', status: 'ended_success', last_updated: '2026-11-28T10:09:00Z' },
  ];
  assert.equal(runProgressOf(noEvent, true).done, 1, 'last_updated decides only when event_at is missing');
});

test('d14-2: runPlans stepsOf selects result_json:event_at AS event_at', async () => {
  const statements = [];
  const deps = {
    executeSql: async (_h, _t, _w, statement) => { statements.push(statement); return S.sqlResult(['plan_id'], []); },
    sqlResultToObjects: () => [], ensureTableColumns: async () => {}, launchRun: async () => ({}), readRun: async () => ({}), cancelRun: async () => ({}),
    now: () => new Date('2026-11-28T10:30:00Z'),
  };
  const RUN_COLUMNS = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];
  deps.executeSql = async (_h, _t, _w, statement) => { statements.push(statement); return S.sqlResult(RUN_COLUMNS, [['p-1', '5001', JSON.stringify({ plan_version: 1, plan_id: 'p-1', session_id: '5001', run_type: 'Discover', order: 1, domain: 'D', core_tables: [], planned_at: '2026-11-28T10:00:00Z' }), 'running', '801', '2026-11-28T10:00:00Z', 'l@example.com', '{}']]); };
  deps.sqlResultToObjects = (r) => { const cols = r.manifest.schema.columns.map((c) => c.name); return (r.result.data_array || []).map((v) => Object.fromEntries(cols.map((c, i) => [c, v[i]]))); };
  await require('../lib/runPlans').createRunPlans(deps).list({ inspireDatabase: S.APP_DB, warehouseId: S.APP_WAREHOUSE, owner: 'l@example.com', reqFor: () => ({ headers: {} }) });
  const stepSql = statements.find((s) => /__inspire_step/.test(s));
  assert.ok(stepSql, 'a step read happened');
  assert.match(stepSql, /result_json:event_at AS event_at/);
});

test('d14-3: the Monitor lib holds no copy of stepCategory or stageProgressOf; it imports the shared file', () => {
  const src = fs.readFileSync(path.join(__dirname, '../../frontend/src/lib/monitorState.js'), 'utf8');
  assert.match(src, /shared\/stageProgress\.mjs/);
  assert.equal(/function stepCategory|function stageProgressOf/.test(src), false, 'no local copies');
});
