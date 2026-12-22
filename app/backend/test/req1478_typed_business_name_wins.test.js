const test = require('node:test');
const assert = require('node:assert/strict');
const { registerWizPlanRoutes } = require('../lib/wizPlanRoutes');

function startPlan(params) {
  const routes = {};
  const sent = [];
  const app = { get() {}, post(p, ...h) { routes[p] = h; } };
  registerWizPlanRoutes(app, {
    requireToken: (_q, _s, n) => n(),
    executeSql: async () => [],
    ensureTableColumns: async () => {},
    sqlResultToObjects: (rows) => rows,
    chatModel: async () => ({ got: { ok: false } }),
    launchRun: async (_req, body) => { sent.push(body.params); return { status: 200, body: { run_id: 7 } }; },
    readRun: async () => ({ ok: false }),
    now: () => new Date('2026-12-22T10:00:00Z'),
  });
  const req = { body: { warehouse_id: 'wh1', inspire_database: 'cat.sch', business_name: 'Example Co', params,
    plan: { runs: [{ run_no: 1, name: 'Sales', tables: ['cat.s.orders'] }] } }, dbHost: 'h', dbToken: 't', headers: {} };
  const res = { code: 200, body: undefined, status(c) { this.code = c; return this; }, json(b) { this.body = b; return this; } };
  return routes['/api/inspire/plan/start'].at(-1)(req, res).then(() => ({ res, sent }));
}

test('REQ-1478: a typed business name reaches the run, not the plan run name (must-fail on the parent)', async () => {
  const { res, sent } = await startPlan({ '00_business_name': 'Typed Business' });
  assert.equal(res.code, 200, JSON.stringify(res.body));
  assert.equal(sent[0]['00_business_name'], 'Typed Business');
});

test('REQ-1478: with no typed name the run still carries a business name (must-keep)', async () => {
  const { sent } = await startPlan({});
  assert.equal(sent[0]['00_business_name'], 'Example Co: Sales');
});
