import test from 'node:test';
import assert from 'node:assert/strict';
import { pickedTableNames, filteredTablesOf } from '../src/lib/tableScope.js';

// REQ-305: Data Filters lists exactly the tables the picker picked, nothing else.
const scopes = { 'Main.Sales.Orders': { rows: [] }, 'main.sales.items': { rows: [] }, 'main.ops.jobs': { rows: [] }, 'other.x.y': { rows: [] } };

test('REQ-305 a table picked alone is the only table listed from its schema; scoped tables outside every pick are left out (must-fail)', () => {
  const got = pickedTableNames(scopes, { catalogs: [], schemas: [], tables: ['main.sales.orders'] });
  assert.deepEqual(got, ['main.sales.orders']);
});

test('REQ-305 a schema read whole lists its scoped tables once, any case; a catalog read whole lists its scoped tables (must-keep)', () => {
  assert.deepEqual(pickedTableNames(scopes, { schemas: ['main.sales'], tables: [] }).sort(), ['Main.Sales.Orders', 'main.sales.items']);
  assert.deepEqual(pickedTableNames(scopes, { catalogs: ['main'] }).sort(), ['Main.Sales.Orders', 'main.ops.jobs', 'main.sales.items']);
  assert.deepEqual(pickedTableNames(scopes, { tables: ['main.sales.orders'], schemas: ['main.sales'] }).filter((n) => /orders/i.test(n)), ['main.sales.orders'], 'no duplicate');
  assert.deepEqual(pickedTableNames(undefined, undefined), []);
});

test('REQ-305 only a picked table with a Row Group is a filtered table', () => {
  const s = { 'main.s.a': { rows: [{ column: 'c', op: 'in', values: ['x'], group: true }] }, 'main.s.b': { rows: [{ column: 'c', op: 'in', values: ['x'], group: true }] } };
  assert.deepEqual(filteredTablesOf(s, ['MAIN.S.A']), ['main.s.a']);
  assert.deepEqual(filteredTablesOf(s, []), []);
});

test('REQ-305: a scoped name a loaded schema listing does not hold is not listed in Data Filters', async () => {
  const { dataTableNames } = await import('../src/lib/tableScope.js');
  const scopes = { 'main.sales.orders': {}, 'main.sales.gone': {}, 'main.other.kept': {} };
  const got = dataTableNames(scopes, { catalogs: [], schemas: ['main.sales'], tables: [] }, { 'main.sales': { tables: ['main.sales.orders'] } });
  assert.deepEqual(got, ['main.sales.orders']);
  assert.deepEqual(dataTableNames(scopes, { catalogs: [], schemas: ['main.sales'], tables: [] }, {}).sort(), ['main.sales.gone', 'main.sales.orders']);
});

test('REQ-305 wiring: Data Filters is fed the picked scope and lists only the tables dataTableNames derives from it', async () => {
  const { readFileSync } = await import('node:fs');
  const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  const launch = read('pages/LaunchPage.jsx');
  const management = read('components/DataManagement.jsx');
  const tables = read('components/useDataTables.js');
  assert.match(launch, /const scope = useMemo\(\(\) => pickedScope\(/, 'the Launch scope is the picked scope');
  assert.match(launch, /<DataManagement[^>]*\bscope=\{findScope \|\| scope\}/, 'the Launch passes that scope to Data Management');
  assert.match(management, /<DataFilters\b[^>]*\bscope=\{scope\}[^>]*\btables=\{listing\.tables\}/, 'Data Management passes the scope and its listed tables to Data Filters');
  assert.match(tables, /dataTableNames\(scopes, scope, listed\)/, 'the listed tables come from the picked scope');
  assert.doesNotMatch(tables, /Object\.keys\(scopes\)/, 'the saved scopes never widen the list');
});
