'use strict';
// C47-S01 T-S01-08 (REQ-593a, REQ-803): the launch's metadata snapshot at ~5,000 tables (60 schemas x 83 tables, one catalog, 30 columns each, ~150k
// column rows) in the REQ-803 scale model of c46ScaleClassify.test.js. Time is scaled the same way, 1 ms = 0.1 s. A statement costs 3 s plus 1 s per
// 25,000-row result chunk (a result over one chunk is paged). The App's own CPU time (JSON lines, gzip; process CPU, so a loaded host does not move it) counts at the same scale, and the 8 view reads run side by side.
// Budget = measured simulated time + 50%, rounded up; the measured value is printed by the test.
const test = require('node:test');
const assert = require('node:assert/strict');
const zlib = require('node:zlib');
const { buildMetadataSnapshot, VIEWS } = require('../lib/metadataSnapshot');

const SCALE = 100;
const CHUNK_ROWS = 25000;
const SCHEMAS = 60;
const PER_SCHEMA = 83;
const COLUMNS_PER_TABLE = 30;
const MEASURED_SIM_SECONDS = 76; // measured: 74.4 to 76.7 s over four runs (the 10 s of statements plus 66 s of the App's CPU)
const BUDGET_SIM_SECONDS = Math.ceil(MEASURED_SIM_SECONDS * 1.5);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const memo = {};
const rowsOf = (view) => memo[view] || (memo[view] = build(view));
function build(view) {
  const cols = VIEWS[view].cols;
  const tableRows = [];
  for (let s = 0; s < SCHEMAS; s += 1) for (let t = 0; t < PER_SCHEMA; t += 1) tableRows.push([`s${s}`, `t${t}`]);
  const make = (s, t, extra) => cols.map((c) => (c === 'table_name' ? t : /schema/.test(c) ? s : /catalog/.test(c) ? 'big' : extra));
  if (view === 'schemata') return Array.from({ length: SCHEMAS }, (_, s) => make(`s${s}`, '', 'x'));
  if (view === 'tables') return tableRows.map(([s, t]) => make(s, t, 'x'));
  if (view === 'columns') return tableRows.flatMap(([s, t]) => Array.from({ length: COLUMNS_PER_TABLE }, (_, k) => make(s, t, `c${k}`)));
  if (view === 'table_tags') return tableRows.map(([s, t]) => make(s, t, 'x'));
  return [];
}

test('T-S01-08: a 4,980-table snapshot is one SELECT per view per catalog, paged, and finishes inside the budget', async () => {
  const statements = [];
  let pages = 0;
  const executeSql = async (host, token, warehouse, sql) => {
    const view = /information_schema`\.`(\w+)`/.exec(sql)[1];
    const rows = rowsOf(view);
    const chunks = Math.max(1, Math.ceil(rows.length / CHUNK_ROWS));
    statements.push({ view, token, chunks });
    pages += chunks;
    await sleep((3 + chunks) * 1000 / SCALE);
    return { result: { data_array: rows } };
  };
  Object.keys(VIEWS).forEach(rowsOf); // the warehouse's rows exist before the clock starts
  const cpu0 = process.cpuUsage();
  const { gz, rows } = await buildMetadataSnapshot({ executeSql, host: 'h', warehouseId: 'w', personToken: 'person', scope: 'big' });
  const used = process.cpuUsage(cpu0);
  const sim = Math.max(...statements.map((s) => 3 + s.chunks)) + (((used.user + used.system) / 1000) * SCALE) / 1000;
  console.log(`c46 snapshot scale: ${SCHEMAS * PER_SCHEMA} tables, ${rows} rows, ${statements.length} statements, ${pages} pages, ${Math.round(gz.length / 1024)} KiB gz, sim ${sim.toFixed(1)} s`);
  assert.equal(statements.length, Object.keys(VIEWS).length, 'one SELECT per view per catalog, not one per table');
  assert.ok(statements.every((s) => s.token === 'person'));
  assert.ok(statements.find((s) => s.view === 'columns').chunks > 1, 'the columns read is paged');
  assert.equal(zlib.gunzipSync(gz).toString().trim().split('\n').length, rows);
  assert.ok(sim <= 720, `inside the launch budget the scale model asserts (720 s): ${sim}`);
  assert.ok(MEASURED_SIM_SECONDS > 0 && sim <= BUDGET_SIM_SECONDS, `simulated ${sim.toFixed(1)} s, budget ${BUDGET_SIM_SECONDS} s (measured ${MEASURED_SIM_SECONDS} s + 50%)`);
});
