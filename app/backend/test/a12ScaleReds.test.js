'use strict';
// a12 (REQ-587, REQ-589; RC0-2-01, RC0-2-02): the whole Unity Catalog at scale. Written first, fail on the base.
const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');
const { registerScopeCountsRoutes } = require('../lib/scopeCounts');
const { classifyScope } = require('../lib/scopeClassify');

const PARAMETER_LIMIT = 10000;

test('RC0-2-02: 25,890 picked tables are read in statements under the warehouse parameter limit, and no SQL text reaches the answer', async () => {
  const tables = Array.from({ length: 25890 }, (_, i) => `main.s${i % 50}.t${i}`);
  const made = makeApp({ statements: {
    "constraint_type = 'FOREIGN KEY'": () => ({ rows: [] }),
    "constraint_type = 'PRIMARY KEY'": () => ({ rows: [] }),
    'information_schema.columns': () => ({ rows: [] }),
  } });
  made.state.sqlErrors = {};
  const srv = await listen(made.app);
  try {
    const r = await fetch(`${srv.url}/api/relationships?warehouse_id=wh1`, { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-email': 'owner@example.com' }, body: JSON.stringify({ tables }) });
    const text = await r.text();
    assert.equal(r.status, 200, text.slice(0, 300));
    assert.ok(!/SQL failed/.test(text), 'no SQL text in the answer');
    const counted = made.sqlCalls.filter((c) => Array.isArray(c.parameters) && c.parameters.length);
    assert.ok(counted.length >= 3, 'the columns, keys and declared-key reads each bind the scope');
    assert.ok(counted.every((c) => c.parameters.length < PARAMETER_LIMIT), `every statement binds fewer than ${PARAMETER_LIMIT} parameters`);
    const columns = made.sqlCalls.filter((c) => /information_schema\.columns/.test(c.sql));
    assert.equal(new Set(columns.flatMap((c) => c.parameters.map((p) => p.value))).size, 50, 'every schema of the scope is read (one parameter per schema, not per table)');
  } finally { srv.close?.(); }
});

test('RC0-2-01: scope counts and classify read one source: the internal catalog is out of both, a catalog the budget skipped keeps its real count', async () => {
  const SCHEMAS = { main: ['a', 'b'], other: ['c'], __databricks_internal_catalog_x: ['z'] };
  const TABLES = { main: { a: ['t1', 't2', 't3'], b: ['t4'] }, other: { c: ['t5', 't6'] }, __databricks_internal_catalog_x: { z: Array.from({ length: 50 }, (_, i) => `i${i}`) } };
  const query = async (sql) => {
    if (/information_schema\.catalogs/i.test(sql)) return Object.keys(SCHEMAS).map((catalog_name) => ({ catalog_name, comment: '' }));
    if (/GROUP BY catalog_name/i.test(sql)) return Object.entries(SCHEMAS).map(([catalog_name, s]) => ({ catalog_name, n: String(s.length) }));
    if (/GROUP BY table_catalog/i.test(sql)) return Object.entries(TABLES).map(([table_catalog, by]) => ({ table_catalog, n: String(Object.values(by).flat().length) }));
    const cat = (/`([^`]+)`\.information_schema\.(schemata|tables)/i.exec(sql) || [])[1];
    if (/information_schema\.schemata/i.test(sql)) return (SCHEMAS[cat] || []).map((schema_name) => ({ catalog_name: cat, schema_name, comment: '' }));
    return Object.entries(TABLES[cat] || {}).flatMap(([table_schema, names]) => names.map((table_name) => ({ table_catalog: cat, table_schema, table_name, table_type: 'MANAGED', comment: '' })));
  };
  const routes = {};
  registerScopeCountsRoutes({ get: (p, ...h) => { routes[p] = h; } }, { requireToken: (_q, _s, n) => n(), executeSql: async (_h, _t, _w, sql) => query(sql), sqlResultToObjects: (r) => r });
  let counted;
  await routes['/api/inspire/scope/counts'].at(-1)({ query: { warehouse_id: 'wh' }, dbHost: 'h', dbToken: 't', headers: {} }, { status() { return this; }, json(b) { counted = b; } });
  let t = 0;
  const classified = await classifyScope({ query, ask: async () => '', now: () => (t += 1000) }, { budgetMs: 1500 });
  const names = classified.catalogs.map((c) => c.name);
  assert.deepEqual(names, counted.catalogs.map((c) => c.name), 'the same catalogs in both');
  assert.ok(!names.some((n) => n.startsWith('__databricks_internal')), 'the internal catalog is never listed');
  const total = (rows) => rows.reduce((n, c) => n + c.tables, 0);
  assert.equal(total(classified.catalogs), total(counted.catalogs), 'one table count, even where the budget skipped the read');
  assert.deepEqual(classified.catalogs.map((c) => c.tables), counted.catalogs.map((c) => c.tables));
});
