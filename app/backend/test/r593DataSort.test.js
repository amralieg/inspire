// REQ-593 C3: "Find suitable data for me" never fails the whole step for one unreadable catalog. The readable catalogs carry on and the
// unreadable one is named in the answer (plan.unreadable), so the step can show it with Request Access.
const test = require('node:test');
const assert = require('node:assert/strict');
const { registerWizPlanRoutes } = require('../lib/wizPlanRoutes');

const ROWS = ['open.sales.orders', 'open.sales.items', 'open.ops.shifts'].map((t) => t.split('.'));
function sorted(catalogs) {
  const routes = {};
  const app = { get() {}, post(p, ...h) { routes[p] = h; } };
  registerWizPlanRoutes(app, {
    requireToken: (_q, _s, n) => n(),
    executeSql: async (_h, _t, _w, sql) => {
      if (/`locked`/.test(sql)) throw new Error('[INSUFFICIENT_PERMISSIONS] User does not have USE CATALOG on Catalog locked');
      return /information_schema\.columns/i.test(sql)
        ? ROWS.map(([c, s, n]) => ({ table_catalog: c, table_schema: s, table_name: n, column_name: 'id', data_type: 'bigint', comment: '' }))
        : ROWS.map(([c, s, n]) => ({ table_catalog: c, table_schema: s, table_name: n, table_type: 'MANAGED', comment: '' }));
    },
    sqlResultToObjects: (rows) => rows,
    chatModel: async () => ({ got: { ok: true, data: { choices: [{ message: { content: JSON.stringify({ runs: [{ name: 'Core', why: 'join', tables: ROWS.map((r) => ({ table: r.join('.'), why: 'x' })) }], left_out: [] }) } }] } } }),
    launchRun: async () => ({ status: 500, body: {} }),
    readRun: async () => ({ ok: false }),
    now: () => new Date('2026-11-28T10:00:00Z'),
  });
  const req = { body: { warehouse_id: 'wh1', catalogs, business_name: 'Example Co' }, dbHost: 'h', dbToken: 't', headers: { 'x-forwarded-email': 'p@example.com' } };
  const res = { code: 200, body: undefined, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  return routes['/api/inspire/plan/sort'].at(-1)(req, res).then(() => res);
}

test('REQ-593 C3: one unreadable catalog does not fail the sort; it is listed as unreadable and the readable one carries on (must-fail on the base)', async () => {
  const res = await sorted(['open', 'locked']);
  assert.equal(res.code, 200, JSON.stringify(res.body));
  assert.deepEqual(res.body.unreadable, ['locked']);
  assert.equal(res.body.runs.flatMap((r) => r.tables).length, 3);
  assert.doesNotMatch(JSON.stringify(res.body), /could not read the table names/);
});

test('REQ-593 C3: when every picked catalog is unreadable the answer names them and holds no dead-end text (must-fail on the base)', async () => {
  const res = await sorted(['locked']);
  assert.equal(res.code, 403, JSON.stringify(res.body));
  assert.deepEqual(res.body.unreadable, ['locked']);
  assert.doesNotMatch(String(res.body.error), /Check that the App can read them/);
});

test('REQ-1578: Find suitable data never offers a table Inspire made for itself, and keeps the person\'s own tables', async () => {
  const rows = [['open', 'sales', 'orders'], ['open', 'sales', '__inspire_session'], ['open', 'sales', 'orders__implement_scope__candidate'],
    ['open', '_inspire_acme_churn', 'r1_results'], ['open', 'sales', '_inspire_r1_results'], ['open', '_inspire', 'my_table']];
  let sent = '';
  const routes = {};
  registerWizPlanRoutes({ get() {}, post(p, ...h) { routes[p] = h; } }, {
    requireToken: (_q, _s, n) => n(),
    executeSql: async (_h, _t, _w, sql) => /information_schema\.columns/i.test(sql)
      ? rows.map(([c, s, n]) => ({ table_catalog: c, table_schema: s, table_name: n, column_name: 'id', data_type: 'bigint', comment: '' }))
      : rows.map(([c, s, n]) => ({ table_catalog: c, table_schema: s, table_name: n, table_type: 'MANAGED', comment: '' })),
    sqlResultToObjects: (r) => r,
    chatModel: async (_req, messages) => { sent = JSON.stringify(messages); return { got: { ok: true, data: { choices: [{ message: { content: JSON.stringify({ runs: [], left_out: [] }) } }] } } }; },
    launchRun: async () => ({ status: 500, body: {} }),
    readRun: async () => ({ ok: false }),
    now: () => new Date('2026-11-28T10:00:00Z'),
  });
  const req = { body: { warehouse_id: 'wh1', catalogs: ['open'], business_name: 'Example Co' }, dbHost: 'h', dbToken: 't', headers: { 'x-forwarded-email': 'p@example.com' } };
  const res = { code: 200, body: undefined, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  await routes['/api/inspire/plan/sort'].at(-1)(req, res);
  assert.match(sent, /open\.sales\.orders \|/);
  assert.match(sent, /open\._inspire\.my_table/);
  assert.doesNotMatch(sent, /__inspire_session|__implement_scope|_inspire_acme_churn|_inspire_r1_results/);
});
