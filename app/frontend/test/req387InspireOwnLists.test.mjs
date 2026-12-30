import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

test('REQ-387: Data Management column search and relationships read Inspire-free tables and schemas only', () => {
  const DM = require('../../backend/lib/dataManagement');
  const R = require('../../backend/lib/relationships');
  const [search] = DM.columnSearchStatements({ schemas: ['main.s'] }, 'id');
  assert.match(search.statement.sql, /NOT \(lower\(c\.table_name\) RLIKE '\^__\?inspire_/);
  assert.match(search.statement.sql, /lower\(c\.table_schema\) RLIKE '\^_inspire_'/);
  const columns = R.scopeColumnsStatement('main', ['main.s.orders']);
  assert.match(columns.sql, /NOT \(lower\(table_name\) RLIKE '\^__\?inspire_/);
  assert.match(columns.sql, /lower\(table_schema\) RLIKE '\^_inspire_'/);
});

test('REQ-387: Find suitable data never offers a table Inspire made for itself and keeps the person\'s own tables', async () => {
  const { registerWizPlanRoutes } = require('../../backend/lib/wizPlanRoutes');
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
