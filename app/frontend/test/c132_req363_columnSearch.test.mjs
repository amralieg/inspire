import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { hitRowsOf } from '../src/lib/columnHits.js';

const require = createRequire(import.meta.url);
const DM = require('../../backend/lib/dataManagement.js');
const { scopeRowsOf } = require('../../backend/test/support/implementApp.js');

// REQ-363 (Amr): typing "brand" lists only the columns whose name has brand in it, each with its table; a column name found in several tables offers Apply to all (sameTables).
const rows = [
  { table: 'c.s.orders', column: 'brand', data_type: 'string' },
  { table: 'c.s.items', column: 'brand', data_type: 'string' },
  { table: 'c.s.items', column: 'sub_brand_code', data_type: 'string' },
  { table: 'c.s.orders', column: 'brand_id', data_type: 'int' },
];

test('REQ-363: every hit carries its table, exact names come first, and the same column in two tables lists both for Apply to all', () => {
  const hits = hitRowsOf(rows, 'brand');
  assert.deepEqual(hits.map((h) => `${h.column}@${h.table}`), ['brand@c.s.items', 'brand@c.s.orders', 'brand_id@c.s.orders', 'sub_brand_code@c.s.items']);
  assert.deepEqual(hits[0].sameTables.sort(), ['c.s.items', 'c.s.orders']);
  assert.deepEqual(hits.map((h) => h.first), [true, false, true, true], 'one Apply to all per column name');
  assert.deepEqual(hits[2].sameTables, ['c.s.orders'], 'a column in one table has no all-tables list beyond itself');
});

test('REQ-363 (must-exclude): the search a person runs lists only the columns with the text, and the star and case of the typed text do not matter', () => {
  const columnsByTable = {
    'c.s.orders': [{ column_name: 'brand', data_type: 'string' }, { column_name: 'brand_id', data_type: 'int' }, { column_name: 'price', data_type: 'double' }],
    'c.s.items': [{ column_name: 'brand', data_type: 'string' }, { column_name: 'sub_brand_code', data_type: 'string' }, { column_name: 'item_id', data_type: 'bigint' }],
  };
  const scope = { tables: ['c.s.orders', 'c.s.items'] };
  for (const typed of ['*BRAND*', 'brand', 'Brand']) {
    const parts = DM.columnSearchStatements(scope, typed).map(({ catalog, statement }) => ({ catalog, rows: scopeRowsOf(columnsByTable, statement.sql, statement.parameters) }));
    const hits = hitRowsOf(DM.mergeColumnHits(parts).hits, typed);
    assert.deepEqual(hits.map((h) => `${h.column}@${h.table}`), ['brand@c.s.items', 'brand@c.s.orders', 'brand_id@c.s.orders', 'sub_brand_code@c.s.items'], `typed ${typed}`);
    assert.ok(!hits.some((h) => !h.column.toLowerCase().includes('brand')), `typed ${typed}: a column without brand is listed`);
  }
});

test('REQ-369: the column search keeps a Read tick per table column and lists the columns left out under Filters in use', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/components/DataFilters.jsx', import.meta.url), 'utf8');
  assert.match(src, /type="checkbox" aria-label=\{`Read \$\{name\} in \$\{shortName\(hit\.table\)\}`\}/, 'a Read tick on each search row');
  assert.match(src, /Read \$\{hit\.column\} in all \$\{hit\.sameTables\.length\} tables/, 'Read in all for an exact-name group');
  assert.match(src, /Columns left out: \{leftOutColumns\.length\}/);
  assert.match(src, /data-left-out-column=\{full\}/);
});
