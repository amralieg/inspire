const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROUTES = ['/api/money/rate-sample', '/api/money/currency-rates', '/api/money/value-preview'];
const PERSON = 'person-token';
const APP = 'app-sp-token';

async function tokensUsed(modulePath) {
  const { registerImplementRoutes } = require(modulePath);
  const handlers = {};
  const app = new Proxy({}, { get: (_t, verb) => (route, ...fns) => { handlers[`${String(verb).toUpperCase()} ${route}`] = fns[fns.length - 1]; } });
  const seen = [];
  const executeSql = async (_host, token) => { seen.push(token); return { result: { data_array: [] }, manifest: { schema: { columns: [] } } }; };
  registerImplementRoutes(app, {
    requireToken: (_q, _s, next) => next(),
    executeSql,
    sqlResultToObjects: () => [],
    dbFetch: async () => ({}),
    appToken: async () => APP,
    splitInspireDatabase: (v) => { const p = String(v || '').split('.'); return p.length === 2 ? { catalog: p[0], schema: p[1] } : null; },
    fetchInspireSessionWidgetRow: async () => ({ table_scope: '' }),
  });
  const out = {};
  for (const route of ROUTES) {
    seen.length = 0;
    const handler = handlers[`POST ${route}`];
    assert.ok(handler, `${route} is registered`);
    const req = { dbToken: PERSON, dbHost: 'https://host.example', headers: { 'x-warehouse-id': 'wh1' }, query: { session_id: '1', inspire_database: 'cat.sch' }, params: {}, body: { rate_table: { table: 'c.s.rates' }, base: 'USD', table: 'c.s.t', currency_column: 'cur', rate_column: 'rate', currencies: ['EUR'], warehouse_id: 'wh1', session_id: 1, value: { method: 'column', column: 'amount', currency: 'USD' } } };
    const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(p) { this.payload = p; return this; }, setHeader() {}, end() {} };
    await handler(req, res).catch(() => {});
    out[route] = [...seen];
  }
  return out;
}

test('REQ-1168: real money routes read with the person token only', async () => {
  const used = await tokensUsed('../implementRoutes.js');
  for (const route of ROUTES.filter((r) => r !== '/api/money/currency-rates')) {
    assert.ok(used[route].length >= 1, `${route} reached a SQL read`);
    for (const t of used[route]) assert.equal(t, PERSON, route);
  }
  for (const t of used['/api/money/currency-rates']) assert.equal(t, PERSON);
});

test('REQ-1168: planted copy that reads a money route with the App token is caught', async () => {
  const src = path.join(__dirname, '..', 'implementRoutes.js');
  const copy = path.join(__dirname, '..', `.planted_req1168_${process.pid}.js`);
  const text = fs.readFileSync(src, 'utf8');
  const at = text.indexOf("app.post('/api/money/rate-sample'");
  const planted = text.slice(0, at) + text.slice(at).replace('const token = req.dbToken;', 'const token = await appToken();');
  assert.notEqual(planted, text);
  fs.writeFileSync(copy, planted);
  try {
    const used = await tokensUsed(copy);
    assert.ok(used['/api/money/rate-sample'].some((t) => t !== PERSON), 'the App-token read is seen');
  } finally { fs.rmSync(copy, { force: true }); }
});
