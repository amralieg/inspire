// REQ-587 W3 (T-587-UI-03): GET /api/inspire/scope/counts?warehouse_id=
//   The live counts shown on the scope step: for every Unity Catalog catalog the person can read, how many schemas and tables it holds.
//   Reads information_schema only (names, never data rows), skips the system and __ catalogs and the information_schema schemas.
//   Answers { catalogs: [{ name, schemas, tables }] }, sorted by name; a readable catalog with no schema answers 0 and 0.
const text = (v) => String(v == null ? '' : v).trim();
const skipped = (name) => !name || name.toLowerCase() === 'system' || name.startsWith('__');

// The one source of the scope numbers (scope step, classify): readable catalogs minus the skipped ones, with their schema and table counts.
async function readCounts(query) {
  const catalogs = await query('SELECT catalog_name FROM system.information_schema.catalogs');
  const schemas = await query("SELECT catalog_name, COUNT(*) AS n FROM system.information_schema.schemata WHERE schema_name <> 'information_schema' GROUP BY catalog_name");
  const tables = await query("SELECT table_catalog, COUNT(*) AS n FROM system.information_schema.tables WHERE table_schema <> 'information_schema' GROUP BY table_catalog");
  const by = (rows, key) => new Map(rows.map((r) => [text(r[key]), Number(r.n) || 0]));
  const s = by(schemas, 'catalog_name');
  const t = by(tables, 'table_catalog');
  return catalogs.map((r) => text(r.catalog_name)).filter((name) => !skipped(name)).sort()
    .map((name) => ({ name, schemas: s.get(name) || 0, tables: t.get(name) || 0 }));
}

async function counts(deps, req) {
  const warehouseId = text(req.query && req.query.warehouse_id);
  if (!warehouseId) throw Object.assign(new Error('Pick a SQL warehouse first.'), { statusCode: 400 });
  return { catalogs: await readCounts(async (sql) => deps.sqlResultToObjects(await deps.executeSql(req.dbHost, req.dbToken, warehouseId, sql))) };
}

function registerScopeCountsRoutes(app, deps, { requireToken } = deps) {
  app.get('/api/inspire/scope/counts', requireToken, async (req, res) => {
    try {
      res.json(await counts(deps, req));
    } catch (err) {
      if (!err || !err.statusCode) console.warn(`   scope counts failed: ${String(err && err.message).slice(0, 300)}`);
      res.status(err && err.statusCode ? err.statusCode : 500).json({ error: err && err.statusCode ? err.message : 'The counts could not be read. Try again.' });
    }
  });
}

module.exports = { registerScopeCountsRoutes, readCounts };
