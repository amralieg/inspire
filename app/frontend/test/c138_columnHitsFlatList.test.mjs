import test from 'node:test';
import assert from 'node:assert/strict';
import { hitRowsOf, termOf } from '../src/lib/columnHits.js';

const rows = [
  { table: 'c.s.orders', column: 'customer_segment', data_type: 'string' },
  { table: 'c.s.orders', column: 'segment', data_type: 'string' },
  { table: 'c.s.items', column: 'segment', data_type: 'string' },
  { table: 'c.s.items', column: 'segment_code', data_type: 'int' },
  { table: 'c.s.items', column: 'my_segment_id', data_type: 'int' },
];

// REQ-384 (Amr): the result is a flat list of matching columns; no header rows and no rows that start with a table name.
test('REQ-384: one flat row per matching column, exact name first, then starts-with, then contains', () => {
  const hits = hitRowsOf(rows, 'segment');
  assert.equal(hits.length, rows.length, 'one row per table and column, nothing added as a header');
  assert.deepEqual(hits.map((h) => h.column), ['segment', 'segment', 'segment_code', 'customer_segment', 'my_segment_id']);
  for (const h of hits) {
    assert.ok(h.column.toLowerCase().includes('segment'), `${h.column} matches the text`);
    assert.notEqual(h.column, h.table, 'a row never leads with a table name');
    assert.ok(h.table && 'type' in h);
  }
});

test('REQ-384 (must-keep): the rows the route returned are kept as they are, and an empty answer gives an empty list', () => {
  assert.deepEqual(hitRowsOf([], 'segment'), []);
  assert.equal(hitRowsOf([rows[0]], 'segment')[0].type, 'string');
});

// REQ-379 (Amr): segment* / *segment / *segment*: the stars are not part of the text that is ranked and highlighted.
test('REQ-379: the stars are dropped from the ranked text, so segment*, *segment and *segment* rank the same as segment', () => {
  const plain = hitRowsOf(rows, 'segment').map((h) => `${h.column}@${h.table}`);
  for (const text of ['segment*', '*segment', '*segment*', ' *SEGMENT* ']) {
    assert.equal(termOf(text), 'segment');
    assert.deepEqual(hitRowsOf(rows, text).map((h) => `${h.column}@${h.table}`), plain);
  }
});

// REQ-363 (Amr): a column name in several tables is offered once for Apply to all.
test('REQ-363: the same column in two tables marks one first row and lists both tables', () => {
  const hits = hitRowsOf(rows, 'segment').filter((h) => h.key === 'segment');
  assert.deepEqual(hits.map((h) => h.first), [true, false]);
  assert.deepEqual([...hits[0].sameTables].sort(), ['c.s.items', 'c.s.orders']);
  assert.equal(hitRowsOf(rows, 'segment').find((h) => h.column === 'segment_code').sameTables.length, 1);
});

import * as H383 from '../src/lib/columnHits.js';
test('REQ-383: only columns are searched, a table-only or schema-only row is never a hit', () => {
  const hits = H383.hitRowsOf([{ table: 'c.s.orders', column: 'segment' }, { table: 'c.s.segments' }, { schema: 'segment' }, { table: 'c.s.t', column: '' }], 'segment');
  assert.deepEqual(hits.map((h) => h.column), ['segment']);
});

import * as H384 from '../src/lib/columnHits.js';
test('REQ-384: columns that do not contain the search text are not listed', () => {
  const hits = H384.hitRowsOf([{ table: 'c.s.t', column: 'segment' }, { table: 'c.s.t', column: 'order_id' }, { table: 'c.s.t', column: 'amount' }], 'segment');
  assert.deepEqual(hits.map((h) => h.column), ['segment']);
});

import * as H379 from '../src/lib/columnHits.js';
test('REQ-379: segment* matches names starting with it, *segment names ending with it, *segment* names containing it', () => {
  const rows = ['segment', 'segment_code', 'customer_segment', 'my_segment_id'].map((column) => ({ table: 'c.s.t', column }));
  const names = (q) => H379.narrowByWildcard(H379.hitRowsOf(rows, q), q).map((h) => h.column).sort();
  assert.deepEqual(names('segment*'), ['segment', 'segment_code']);
  assert.deepEqual(names('*segment'), ['customer_segment', 'segment']);
  assert.deepEqual(names('*segment*'), ['customer_segment', 'my_segment_id', 'segment', 'segment_code']);
  assert.deepEqual(names('segment'), ['customer_segment', 'my_segment_id', 'segment', 'segment_code']);
});

import * as H385 from '../src/lib/columnHits.js';
test('REQ-385: a row reads <..>.table.column collapsed and catalog.schema.table.column expanded', () => {
  assert.equal(H385.dottedName('c.s.orders', 'segment', true), '<..>.orders.segment');
  assert.equal(H385.dottedName('c.s.orders', 'segment', false), 'c.s.orders.segment');
});

import * as H372 from '../src/lib/columnHits.js';
test('REQ-372: every listed column offers Row filter, text columns also offer Load groups', () => {
  const hits = H372.hitRowsOf([{ table: 'c.s.t', column: 'segment', data_type: 'string' }, { table: 'c.s.t', column: 'segment_id', data_type: 'int' }], '');
  assert.deepEqual(hits.map((h) => h.actions), [['Row filter', 'Load groups'], ['Row filter']]);
});

import * as H377 from '../src/lib/columnHits.js';
test('REQ-377: Filters in use lists only real filters, an empty or column-less entry never counts', () => {
  const store = { 'c.s.a': [{ column: 'segment', op: '=' }, {}], 'c.s.b': [] };
  const used = H377.filtersInUse(['c.s.a', 'c.s.b'], (t) => store[t]);
  assert.deepEqual(used.map((u) => [u.table, u.index]), [['c.s.a', 0]]);
  assert.deepEqual(H377.filtersInUse(['c.s.b'], (t) => store[t]), []);
});

import * as H378 from '../src/lib/columnHits.js';
test('REQ-378: a failed column search is one line with the reason and Try again', () => {
  assert.equal(H378.searchErrorLine(new Error('The warehouse is stopped.\n  Start it.')), 'The warehouse is stopped. Start it. Try again.');
  assert.equal(H378.searchErrorLine({}), 'The columns could not be searched. Try again.');
  assert.equal(H378.searchErrorLine(new Error('Network down. Try again.')), 'Network down. Try again.');
});

import * as H380 from '../src/lib/columnHits.js';
test('REQ-380: loaded groups keep their value and count, a blank value is dropped and a missing count is 0', () => {
  assert.deepEqual(H380.groupRows([{ value: 'a', records: '12' }, { value: '', records: 3 }, { value: null }, { value: 'b' }]), [{ value: 'a', records: 12 }, { value: 'b', records: 0 }]);
  assert.deepEqual(H380.groupRows(undefined), []);
});
