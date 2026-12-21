import test from 'node:test';
import assert from 'node:assert/strict';
import { hitRowsOf } from '../src/lib/columnHits.js';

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

test('REQ-363 (must-exclude): the product search pattern keeps a column without the text out, and the star and case of the typed text do not matter', async () => {
  const { createRequire } = await import('node:module');
  const dm = createRequire(import.meta.url)('../../backend/lib/dataManagement.js');
  const all = [...rows, { table: 'c.s.orders', column: 'price', data_type: 'double' }];
  // The warehouse applies the product's `column_name ILIKE :q`; the same pattern is applied here to the unfiltered fixture.
  const [{ statement }] = dm.columnSearchStatements({ catalogs: ['c'] }, '*BRAND*');
  assert.match(statement.sql, /c\.column_name ILIKE :q/);
  const pattern = statement.parameters.find((p) => p.name === 'q').value;
  const re = new RegExp(`^${pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*')}$`, 'i');
  const answered = all.filter((r) => re.test(r.column));
  const hits = hitRowsOf(answered, '*BRAND*');
  assert.equal(hits.length, 4);
  assert.ok(!hits.some((h) => h.column === 'price'));
  assert.equal(hitRowsOf(answered, 'brand').length, hits.length, 'star and case of the typed text do not change the hits');
  assert.ok(!re.test('price'), 'a column without the text does not match the product pattern');
});
