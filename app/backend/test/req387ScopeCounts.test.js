const test = require('node:test');
const assert = require('node:assert/strict');
const { registerScopeCountsRoutes } = require('../lib/scopeCounts');

async function counts(rows) {
  const routes = {};
  const sqls = [];
  const executeSql = async (_h, _t, _w, sql) => {
    sqls.push(sql);
    if (/information_schema\.catalogs/i.test(sql)) return [{ catalog_name: 'main' }];
    const kind = /information_schema\.schemata/i.test(sql) ? 'schemas' : 'tables';
    const own = /RLIKE/i.test(sql);
    return [{ catalog_name: 'main', table_catalog: 'main', n: String(rows[kind][own ? 'person' : 'all']) }];
  };
  registerScopeCountsRoutes({ get: (p, ...h) => { routes[p] = h; } }, { requireToken: (_q, _s, n) => n(), executeSql, sqlResultToObjects: (r) => r });
  const handlers = routes['/api/inspire/scope/counts'];
  let body = null;
  await handlers[handlers.length - 1]({ query: { warehouse_id: 'wh1' }, dbHost: 'h', dbToken: 't', headers: {} }, { status() { return this; }, json(b) { body = b; } });
  return { body, sqls };
}

test('REQ-387: the scope counts leave out Inspire own tables, views and result schemas', async () => {
  const { body, sqls } = await counts({ schemas: { all: 9, person: 4 }, tables: { all: 80, person: 57 } });
  assert.deepEqual(body.catalogs, [{ name: 'main', schemas: 4, tables: 57 }]);
  const tableSql = sqls.find((s) => /information_schema\.tables/i.test(s));
  const schemaSql = sqls.find((s) => /information_schema\.schemata/i.test(s));
  assert.match(tableSql, /__implement_scope/);
  assert.match(tableSql, /\^_inspire_/);
  assert.match(schemaSql, /NOT RLIKE '\^_inspire_'/);
});
