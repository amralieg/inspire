// REQ-1146: every dashboard dataset parameter is bound to its default before the statement API sees the query (no ":filter_N" reaches the warehouse). Browser-free: runs boundSql and dashFailures directly.
import test from 'node:test'; import assert from 'node:assert/strict';
import { apiSql } from './apiSql.mjs';
import { mkdtempSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join, dirname } from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), live = join(here, '..');
const dataset = { displayName: 'p1', parameters: [
  { keyword: 'filter_0', complexType: 'RANGE' },
  { keyword: 'filter_1', complexType: 'MULTI', defaultSelection: { values: { dataType: 'STRING', values: [{ value: "a'b" }] } } },
  { keyword: 'filter_2', complexType: 'MULTI', defaultSelection: { values: { dataType: 'STRING' } } }],
queryLines: ['select 1 where (:filter_0 IS NULL OR :filter_0.min IS NULL) AND array_contains(:filter_1, 1) AND size(:filter_2) = 0'] };
const dash = JSON.stringify({ datasets: [dataset] });
// Run the real dashFailures against an injected api and a stub page; returns the statements the warehouse received.
async function probe(mod) {
  const seen = [];
  const api = async (path, init) => {
    if (path.includes('/lakeview/dashboards/')) return { status: 200, j: { serialized_dashboard: dash } };
    const sql = JSON.parse(init.body).statement; seen.push(sql);
    const unbound = /:filter_\d/.test(sql); // the warehouse rejects an unbound parameter
    return { status: 200, j: { status: { state: unbound ? 'FAILED' : 'SUCCEEDED', error: { message: unbound ? 'UNBOUND_SQL_PARAMETER' : '' } }, result: { data_array: unbound ? [] : [[1]] } } };
  };
  const page = { goto: async () => {}, waitForTimeout: async () => {}, locator: () => ({ innerText: async () => 'ok' }) };
  return { seen, f: await mod.dashFailures(page, { dash: 'abc123', warehouse: 'w1', dashWait: 1, sql: apiSql(api) }, api) };
}
test('REQ-1146 must-keep: real code binds MULTI and RANGE parameters, warehouse sees no :filter_N, no failure', async () => {
  const mod = await import(pathToFileURL(join(live, 'walk634.mjs')).href);
  const { seen, f } = await probe(mod);
  assert.deepEqual(f, []); assert.equal(seen.length, 1); assert.doesNotMatch(seen[0], /:filter_/);
  assert.match(seen[0], /CAST\(array\('a''b'\) AS ARRAY<STRING>\)/); assert.match(seen[0], /CAST\(array\(\) AS ARRAY<STRING>\)/); assert.match(seen[0], /CAST\(NULL AS STRUCT<min: DATE, max: DATE>\)/);
});
test('REQ-1146 must-fail: a temp copy of the module whose binding is broken is caught by the same probe', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'req1146-'));
  for (const n of ['rowwalk.mjs', 'openScreen.mjs', 'walkSql.mjs']) copyFileSync(join(live, n), join(dir, n));
  const src = readFileSync(join(live, 'walk634.mjs'), 'utf8');
  const broken = src.replace('for (const p of dataset.parameters || []) {', 'for (const p of []) {');
  assert.notEqual(broken, src, 'the plant must change the copy');
  writeFileSync(join(dir, 'walk634.mjs'), broken);
  const { seen, f } = await probe(await import(pathToFileURL(join(dir, 'walk634.mjs')).href));
  assert.match(seen[0], /:filter_0/); assert.match(f[0], /T-DASH-01: dataset "p1" FAILED/);
});
