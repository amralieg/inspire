// c33_wz4 (REQ-774): Marketplace read in place, the loaded-series list on GET /macro/sources, and the safe SQL builders. Fake warehouse, no network.
const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { listen, sqlResultToObjects } = require('./support/implementApp');
const MS = require('../lib/macroSources');
const { registerMacroRoutes } = require('../macroRoutes');

const NOW = new Date('2026-11-23T10:00:00Z');
const ASK = { source: 'marketplace', table: 'mkt_cat.econ.cpi', period_column: 'year', value_column: 'cpi', inspire_database: 'c.s', warehouse_id: 'wh1' };

function appWith(exec) {
  const sqlCalls = [];
  const fetches = [];
  const app = express();
  app.use(express.json());
  registerMacroRoutes(app, {
    requireToken: (req, _res, next) => { req.dbHost = 'https://w.example.com'; req.dbToken = 'user-tok'; next(); },
    executeSql: async (_h, token, warehouse, sql, parameters) => { sqlCalls.push({ sql, parameters, token, warehouse }); return exec(sql); },
    sqlResultToObjects,
    fetchImpl: async (url) => { fetches.push(String(url)); throw new Error('no fetch'); },
    now: () => NOW,
  });
  return { app, sqlCalls, fetches };
}
async function call(made, method, route, body) {
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}${route}`, { method, headers: { 'content-type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { status: resp.status, data: await resp.json().catch(() => ({})) };
  } finally { await srv.close(); }
}

test('WZ4-A the Marketplace stub is gone', () => {
  assert.equal(MS.SOURCES.find((s) => s.id === 'marketplace').configured, true);
  for (const f of ['marketplaceAsk', 'marketplaceReadSql', 'marketplaceSeries', 'loadedSql']) assert.equal(typeof MS[f], 'function', f);
});

test('WZ4-B the read SQL quotes names and binds the country', () => {
  const { sql, parameters } = MS.marketplaceReadSql(MS.marketplaceAsk({ table: 'mkt_cat.econ.cpi', period_column: 'year', value_column: 'cpi', country_column: 'iso3', country: 'USA' }));
  assert.ok(sql.includes('`mkt_cat`.`econ`.`cpi`'));
  assert.ok(sql.includes('WHERE `iso3` = :country'));
  assert.ok(sql.includes('LIMIT 500'));
  assert.ok(!sql.includes('USA'));
  assert.ok(parameters.some((p) => p.value === 'USA'));
  const base = { table: 'a.b.c', period_column: 'p', value_column: 'v' };
  for (const bad of [{ table: 'a.b' }, { table: 'a.b.c; DROP TABLE x' }, { table: 'a.b.c.d' }, { value_column: 'x y' }, { country_column: 'iso3', country: 'usa1' }]) {
    assert.throws(() => MS.marketplaceAsk({ ...base, ...bad }), (e) => e.statusCode === 400, JSON.stringify(bad));
  }
});

test('WZ4-S identifiers with a backtick, dot, space or semicolon are refused with 400 over HTTP', async () => {
  const made = appWith(() => ({ rows: [] }));
  for (const bad of [{ table: 'a.b.c`x' }, { table: 'a.b.c.d' }, { table: 'a.b.c d' }, { table: 'a.b.c;x' }, { value_column: 'v`' }, { value_column: 'v.w' },
    { period_column: 'p q' }, { period_column: 'p;' }, { country_column: 'i`', country: 'USA' }, { country_column: 'i.j', country: 'USA' }]) {
    const got = await call(made, 'POST', '/api/inspire/macro/series', { ...ASK, ...bad });
    assert.equal(got.status, 400, JSON.stringify(bad));
  }
  assert.equal(made.sqlCalls.length, 0, 'no SQL for a refused name');
});

test('WZ4-C an installed share is read in place with the user token: no fetch, no write', async () => {
  const made = appWith(() => ({ rows: [{ period: '2021', value: '2.1' }, { period: '2020', value: '1.2' }] }));
  const got = await call(made, 'POST', '/api/inspire/macro/series', ASK);
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.equal(made.fetches.length, 0);
  assert.ok(!made.sqlCalls.some((c) => /CREATE|INSERT/i.test(c.sql)));
  const reads = made.sqlCalls.filter((c) => c.sql.includes('`mkt_cat`.`econ`.`cpi`'));
  assert.equal(reads.length, 1);
  assert.equal(reads[0].token, 'user-tok');
  assert.equal(got.data.series.source, 'marketplace');
  assert.deepEqual(got.data.series.points.map((p) => p.period), ['2020', '2021']);
  assert.equal(got.data.series.citation.name, 'Databricks Marketplace');
  assert.equal(got.data.series.citation.table, 'mkt_cat.econ.cpi');
});

test('WZ4-D no access is a plain blocked reply', async () => {
  const made = appWith(() => { throw new Error('PERMISSION_DENIED: User does not have SELECT on table'); });
  const got = await call(made, 'POST', '/api/inspire/macro/series', ASK);
  assert.equal(got.status, 200);
  assert.equal(got.data.series.blocked, true);
  assert.ok(got.data.series.message.includes('mkt_cat.econ.cpi') && got.data.series.message.includes('request access'));
});

test('WZ4-E GET sources names the table and the loaded series; a missing table is empty; no query keeps the old body', async () => {
  const row = { source: 'worldbank', indicator: 'NY.GDP.MKTP.KD.ZG', country: 'USA', fetched_at: '2026-12-01T00:00:00Z' };
  const q = '?inspire_database=c.s&warehouse_id=wh1';
  const ok = await call(appWith(() => ({ rows: [row] })), 'GET', `/api/inspire/macro/sources${q}`);
  assert.deepEqual(ok.data.loaded, [row]);
  assert.equal(ok.data.table, 'c.s.__inspire_macro_series');
  const missing = await call(appWith(() => { throw new Error('[TABLE_OR_VIEW_NOT_FOUND] The table cannot be found'); }), 'GET', `/api/inspire/macro/sources${q}`);
  assert.deepEqual(missing.data.loaded, []);
  const other = await call(appWith(() => { throw new Error('boom'); }), 'GET', `/api/inspire/macro/sources${q}`);
  assert.equal(other.status, 200);
  assert.ok(!('loaded' in other.data));
  const bare = await call(appWith(() => ({ rows: [row] })), 'GET', '/api/inspire/macro/sources');
  assert.deepEqual(bare.data, { sources: MS.SOURCES, cache_days: MS.CACHE_DAYS });
});
