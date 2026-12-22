// REQ-587 W3 (T-587-UI-03): GET /api/inspire/scope/counts?warehouse_id=
//   The live counts shown on the scope step: for every Unity Catalog catalog the person can read, how many schemas and tables it holds.
//   Reads information_schema only (names, never data rows), skips the system and __ catalogs and the information_schema schemas.
//   Answers { catalogs: [{ name, schemas, tables }] }, sorted by name; a readable catalog with no schema answers 0 and 0.
const { within } = require('./answerWithin');
const { notInspireOwnSql, OWN_SCHEMA_PATTERN } = require('../../frontend/src/lib/inspireOwnObjects.js');
const text = (v) => String(v == null ? '' : v).trim();
const skipped = (name) => !name || name.toLowerCase() === 'system' || name.startsWith('__');

// The one source of the scope numbers (scope step, classify): readable catalogs minus the skipped ones, with their schema and table counts.
// With `budget` (ms), a count scan still running at the budget gives null counts (not a timeout); `stopped.late` says so.
async function readCounts(query, budget, stopped = {}) {
  const bound = (p) => (budget ? within(p, budget).catch((e) => { if (e.message !== 'budget') throw e; stopped.late = true; return null; }) : p);
  const [catalogs, schemas, tables] = await Promise.all(['SELECT catalog_name FROM system.information_schema.catalogs',
    `SELECT catalog_name, COUNT(*) AS n FROM system.information_schema.schemata WHERE schema_name <> 'information_schema' AND lower(schema_name) NOT RLIKE '${OWN_SCHEMA_PATTERN}' GROUP BY catalog_name`,
    `SELECT table_catalog, COUNT(*) AS n FROM system.information_schema.tables WHERE table_schema <> 'information_schema' AND ${notInspireOwnSql('table_name', 'table_schema')} GROUP BY table_catalog`].map((sql) => bound(query(sql))));
  const by = (rows, key) => (rows ? new Map(rows.map((r) => [text(r[key]), Number(r.n) || 0])) : null);
  const s = by(schemas, 'catalog_name');
  const t = by(tables, 'table_catalog');
  const count = (m, name) => (m ? m.get(name) || 0 : null);
  return (catalogs || []).map((r) => text(r.catalog_name)).filter((name) => !skipped(name)).sort()
    .map((name) => ({ name, schemas: count(s, name), tables: count(t, name) }));
}

async function counts(deps, req) {
  const warehouseId = text(req.query && req.query.warehouse_id);
  if (!warehouseId) throw Object.assign(new Error('Pick a SQL warehouse first.'), { statusCode: 400 });
  const budget = Number(req.query.budget_ms) > 0 ? Number(req.query.budget_ms) : Number(process.env.INSPIRE_PICKER_BUDGET_MS) || 40000;
  const stopped = {};
  const catalogs = await readCounts(async (sql) => deps.sqlResultToObjects(await deps.executeSql(req.dbHost, req.dbToken, warehouseId, sql)), budget, stopped);
  return { catalogs, ...(stopped.late ? { partial: true, partial_note: `Stopped at the time budget (${Math.round(budget / 1000)} s): some counts are not known yet.` } : {}) };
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
