import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REAL = new URL('../src/lib/tableScope.js', import.meta.url);
const ENTRY = { columns: ['order_id', 'status'], rows: [{ column: 'status', op: '=', values: ['gold'] }] };
async function load(mutate) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'r100j13-'));
  const file = path.join(dir, 'scope.mjs');
  writeFileSync(file, mutate(readFileSync(REAL, 'utf8')));
  try { return await import(file); } finally { rmSync(dir, { recursive: true }); }
}
const lines = (m) => ({ scoped: m.tableScopeSummary(ENTRY), kept: m.normalizeTableScope(ENTRY).columns, whole: m.tableScopeSummary({ columns: ['a'], rows: [] }) });
const swap = (from, to) => (s) => { assert.ok(s.includes(from), from); return s.replace(from, to); };

test('REQ-100 must-keep: the Data step line for a scoped table names its columns and its row filter', async () => {
  const r = lines(await load((s) => s));
  assert.equal(r.scoped, '2 columns, rows where status is gold');
  assert.deepEqual(r.kept, ['order_id', 'status']);
  assert.equal(r.whole, '1 column, all rows');
});
test('REQ-100 must-fail: a copy that drops the row filter from the line is caught', async () => {
  const r = lines(await load(swap('rows where ${scope.rows.map(rowFilterText).join(\' and \')}', 'all rows')));
  assert.notEqual(r.scoped, '2 columns, rows where status is gold');
});
test('REQ-100 must-fail: a copy that drops the kept columns is caught', async () => {
  const r = lines(await load(swap('const cols = scope.columns.length;', 'const cols = 0;')));
  assert.notEqual(r.scoped, '2 columns, rows where status is gold');
});
