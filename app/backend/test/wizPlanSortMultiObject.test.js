// BUG-C91-PROPOSE-502 (REQ-070): the plan/sort route reads the LAST JSON object of a model reply that corrects itself, not a 502.
// Same fixture shape as r593DataSort.test.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const { registerWizPlanRoutes } = require('../lib/wizPlanRoutes');

const ROWS = ['open.sales.orders', 'open.sales.items'].map((t) => t.split('.'));
const plan = (name, tables) => JSON.stringify({ runs: [{ name, why: 'join', tables: tables.map((r) => ({ table: r.join('.'), why: 'x' })) }], left_out: [] });

function sortWith(content) {
  const routes = {};
  const app = { get() {}, post(p, ...h) { routes[p] = h; } };
  registerWizPlanRoutes(app, {
    requireToken: (_q, _s, n) => n(),
    executeSql: async (_h, _t, _w, sql) => (/information_schema\.columns/i.test(sql)
      ? ROWS.map(([c, s, n]) => ({ table_catalog: c, table_schema: s, table_name: n, column_name: 'id', data_type: 'bigint', comment: '' }))
      : ROWS.map(([c, s, n]) => ({ table_catalog: c, table_schema: s, table_name: n, table_type: 'MANAGED', comment: '' }))),
    sqlResultToObjects: (rows) => rows,
    chatModel: async () => ({ got: { ok: true, data: { choices: [{ message: { content } }] } } }),
    launchRun: async () => ({ status: 500, body: {} }),
    readRun: async () => ({ ok: false }),
    now: () => new Date('2026-11-28T10:00:00Z'),
  });
  const req = { body: { warehouse_id: 'wh1', catalogs: ['open'], business_name: 'Example Co' }, dbHost: 'h', dbToken: 't', headers: { 'x-forwarded-email': 'p@example.com' } };
  const res = { code: 200, body: undefined, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  return routes['/api/inspire/plan/sort'].at(-1)(req, res).then(() => res);
}

test('BUG-C91-PROPOSE-502: a plan reply with several objects and prose braces answers with the last plan (must-fail on the base)', async () => {
  const content = `${plan('Draft', [ROWS[0]])}\n\nWait, a { brace in prose }; corrected:\n\n${plan('Final', ROWS)}`;
  const res = await sortWith(content);
  assert.equal(res.code, 200, JSON.stringify(res.body));
  assert.deepEqual(res.body.runs.map((r) => r.name), ['Final']);
  assert.equal(res.body.runs.flatMap((r) => r.tables).length, 2);
});

test('BUG-C91-PROPOSE-502: a reply with no plan object is still the 502 (must-keep)', async () => {
  const res = await sortWith('Sorry, { not json } here.');
  assert.equal(res.code, 502, JSON.stringify(res.body));
});
