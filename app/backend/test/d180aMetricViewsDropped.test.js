// D-180A (Amr chose 1A "Drop them"): a metric view is never in a table list the App serves, and Data Filters never offers it.
// The Discover (notebook) side is a separate lane; this guards the App side.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const U = require('../lib/ucReads');

const SRC = path.resolve(__dirname, '..', '..', 'frontend', 'src', 'components');

test('both spellings of a metric view are dropped from a schema listing, with a logged reason', async () => {
  const body = { tables: [
    { name: 'orders', full_name: 'main.s.orders', table_type: 'MANAGED' },
    { name: 'mv_a', full_name: 'main.s.mv_a', table_type: 'METRIC_VIEW' },
    { name: 'mv_b', full_name: 'main.s.mv_b', table_type: 'metric view' },
  ] };
  const logged = [];
  const log = console.log;
  console.log = (l) => logged.push(String(l));
  let got;
  try {
    got = await U.listTables(async () => ({ ok: true, text: async () => JSON.stringify(body) }), 'host', 'token', 'main', 's');
  } finally {
    console.log = log;
  }
  assert.deepEqual(got.items.map((t) => t.name), ['orders']);
  assert.deepEqual(got.metricViews, ['main.s.mv_a', 'main.s.mv_b']);
  assert.ok(logged.some((l) => l.includes('[METRIC-VIEW SKIPPED] 2 metric views left out: mv_a, mv_b')));
});

test('the Data Filters table list drops every named metric view (wiring)', () => {
  const hook = fs.readFileSync(path.join(SRC, 'useDataTables.js'), 'utf8');
  assert.match(hook, /const tables = everyTable\.filter\(\(t\) => !views\.has\(scopeKeyOf\(t\)\)\)/);
  assert.match(hook, /d\.metric_views/, 'the schema listing names the views it left out');
  const dm = fs.readFileSync(path.join(SRC, 'DataManagement.jsx'), 'utf8');
  assert.doesNotMatch(dm, /tables=\{listing\.metricViews/, 'a metric view is never passed on as a table');
});
