'use strict';
// c32_stab1 (REQ-762 priority 2): wizard stability. RC7W-W1a-09 launch refusal text kept whole, W1a-05 classify progress total fixed at start,
// W1a-06 value totals answered from memory within a short TTL.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');
const { classifyScope } = require('../lib/scopeClassify');
const { createRunPlans } = require('../lib/runPlans');

test.after(() => S.stopServer());

const PERSON = 'l@example.com';

test('RC7W-W1a-09: a launch refused with a long reason (29 unreadable tables) keeps the whole reason on the run row', async () => {
  const reason = `You cannot read 29 tables of this scope, so the run did not start. Take them off your selection, or ask the owner of each to grant you SELECT:\n${Array.from({ length: 29 }, (_, i) => `- main.f1.table_${i} (owner: someone@example.com)`).join('\n')}`;
  assert.ok(reason.length > 400);
  const plan = { plan_version: 1, plan_id: 'p-1', session_id: '5001', run_type: 'Discover', order: 1, domain: 'D', core_tables: ['main.f1.a'], planned_at: '2026-11-28T10:00:00Z' };
  const rows = [{ plan_id: 'p-1', session_id: '5001', plan_json: JSON.stringify(plan), status: 'queued', job_run_id: null, owner: PERSON, launch_json: '{}', updated_at: '2026-11-28T10:00:00Z' }];
  const COLUMNS = ['plan_id', 'session_id', 'plan_json', 'status', 'job_run_id', 'updated_at', 'owner', 'launch_json'];
  const param = (parameters, name) => ((parameters || []).find((p) => p.name === name) || {}).value;
  const deps = {
    executeSql: async (_h, _t, _w, sql, parameters) => {
      if (/^\s*UPDATE\b/i.test(sql)) { for (const k of ['status', 'launch_json']) { const v = param(parameters, k); if (v !== undefined) rows[0][k] = v; } return S.sqlResult(['n'], [['1']]); }
      if (/^\s*CREATE\b/i.test(sql)) return S.sqlResult(['ok'], [['1']]);
      return S.sqlResult(COLUMNS, rows.map((r) => COLUMNS.map((c) => r[c] ?? null)));
    },
    sqlResultToObjects: (r) => { const cols = r.manifest.schema.columns.map((c) => c.name); return (r.result.data_array || []).map((v) => Object.fromEntries(cols.map((c, i) => [c, v[i]]))); },
    ensureTableColumns: async () => {},
    launchRun: async () => ({ status: 403, body: { error: reason } }),
    readRun: async () => ({ ok: true, status: 200, data: {} }),
    cancelRun: async () => ({ ok: true }),
    now: () => new Date('2026-11-28T10:30:00Z'),
  };
  await createRunPlans(deps).tick({ inspireDatabase: S.APP_DB, warehouseId: S.APP_WAREHOUSE, reqFor: () => ({ headers: {} }) });
  assert.equal(rows[0].status, 'failed');
  assert.equal(JSON.parse(rows[0].launch_json).reason, reason, 'the reason names every table, not its first 200 characters');
});

test('RC7W-W1a-05: the classify progress total never changes between reads of one progress id', async () => {
  const names = Array.from({ length: 12 }, (_, i) => `cat${i}`);
  const query = async (sql) => {
    if (/information_schema\.catalogs/i.test(sql)) return names.map((n) => ({ catalog_name: n, comment: '' }));
    if (/GROUP BY catalog_name/i.test(sql)) return names.map((n) => ({ catalog_name: n, n: 2 }));
    if (/GROUP BY table_catalog/i.test(sql)) return names.map((n) => ({ table_catalog: n, n: 3 }));
    const cat = (/`(\w+)`\.information_schema/.exec(sql) || [])[1];
    if (/schemata/i.test(sql)) return [{ catalog_name: cat, schema_name: 's', comment: '' }];
    return ['a', 'b', 'c'].map((t) => ({ table_catalog: cat, table_schema: 's', table_name: t, table_type: 'MANAGED', comment: '' }));
  };
  const ask = async (prompt) => [...String(prompt).matchAll(/^(\d+)\. /gm)].map(([, n]) => (/CATALOGS:/.test(prompt) ? `${n}|p|b` : /SCHEMAS of/.test(prompt) ? `${n}|b` : `${n}|p|m`)).join('\n');
  const seen = [];
  await classifyScope({ query, ask, now: Date.now }, { onProgress: (p) => seen.push({ ...p }) });
  const totals = new Set(seen.map((p) => p.total).filter((t) => t > 0));
  assert.equal(totals.size, 1, `one total, saw ${[...totals]}`);
  assert.ok(seen.every((p) => p.done <= p.total), 'done never passes the total');
});

test('RC7W-W1a-06: value totals of the same person answer from memory on a second read inside the TTL', async () => {
  S.reset({ managers: [PERSON] });
  process.env.INSPIRE_VALUE_TOTALS_TTL_MS = '30000';
  let statements = 0;
  S.state.sqlHook = () => { statements += 1; return null; };
  const url = `/api/inspire/value/totals?inspire_database=${S.APP_DB}&warehouse_id=${S.APP_WAREHOUSE}`;
  const first = await S.request('GET', url, { person: PERSON });
  assert.equal(first.status, 200, first.text);
  const afterFirst = statements;
  assert.ok(afterFirst > 0, 'the first read goes to the warehouse');
  const second = await S.request('GET', url, { person: PERSON });
  assert.equal(second.status, 200, second.text);
  assert.equal(statements, afterFirst, 'the second read sends no statement');
  assert.deepEqual(second.data, first.data);
  process.env.INSPIRE_VALUE_TOTALS_TTL_MS = '0';
});
