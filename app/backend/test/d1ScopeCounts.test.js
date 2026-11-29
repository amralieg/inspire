// d1 (REQ-587 W3, T-587-UI-03): GET /api/inspire/scope/counts answers the live counts of the Unity Catalog the person can read, per catalog.
// It reads information_schema only (names, never data rows), skips the system and __ catalogs and the information_schema schemas, and
// answers { catalogs: [{ name, schemas, tables }] } for every readable catalog, also one with 0 schemas.
const test = require('node:test');
const assert = require('node:assert/strict');

function load() {
  try { return require('../lib/scopeCounts'); } catch (err) { assert.fail(`app/backend/lib/scopeCounts.js is missing: ${err.message}`); return null; }
}
const run = async (executeSql, query = { warehouse_id: 'wh1' }) => {
  const { registerScopeCountsRoutes } = load();
  const routes = {};
  registerScopeCountsRoutes({ get: (p, ...h) => { routes[p] = h; } }, { requireToken: (_q, _s, n) => n(), executeSql, sqlResultToObjects: (r) => r });
  const handlers = routes['/api/inspire/scope/counts'];
  assert.ok(handlers, 'the route is registered');
  let out = { code: 200, body: null };
  const res = { status(c) { out.code = c; return res; }, json(b) { out.body = b; return res; } };
  await handlers[handlers.length - 1]({ query, dbHost: 'h', dbToken: 't', headers: {} }, res);
  return { ...out, handlers };
};
const sqls = [];
const answer = async (_h, _t, _w, sql) => {
  sqls.push(sql);
  if (/information_schema\.catalogs/i.test(sql)) return [{ catalog_name: 'main' }, { catalog_name: 'empty' }, { catalog_name: 'system' }, { catalog_name: '__internal' }];
  if (/information_schema\.schemata/i.test(sql)) return [{ catalog_name: 'main', n: '4' }];
  if (/information_schema\.tables/i.test(sql)) return [{ table_catalog: 'main', n: '57' }];
  return [];
};

test('T-587-UI-03 backend: the counts per readable catalog come from information_schema, system and __ catalogs are skipped', async () => {
  const got = await run(answer);
  assert.equal(got.code, 200, JSON.stringify(got.body));
  assert.deepEqual(got.body.catalogs, [{ name: 'empty', schemas: 0, tables: 0 }, { name: 'main', schemas: 4, tables: 57 }]);
  assert.ok(sqls.every((s) => !/select\s+\*/i.test(s)), 'no data rows are read');
  assert.ok(sqls.some((s) => /<>\s*'information_schema'/i.test(s)), 'information_schema itself is not counted');
});

test('T-587-UI-03 backend: no warehouse answers a plain 400', async () => {
  const got = await run(answer, {});
  assert.equal(got.code, 400);
  assert.match(got.body.error, /^[A-Z][^\n]*\.$/);
});

test('T-587-UI-03 backend: server.js registers the route and routePolicy lists it', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'server.js'), 'utf8'), /registerScopeCountsRoutes\(app/);
  assert.ok(require('../lib/routePolicy').ROUTE_POLICY['GET /api/inspire/scope/counts'], 'a route policy entry exists');
});
