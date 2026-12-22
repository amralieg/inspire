// REQ-384 (Amr, 16 Nov): a column search shows only the columns that match, one flat row each, never a table name as a header or a row lead.
// Runs hitRowsOf (the call site in DataFilters.jsx) on the real source, and on mutated copies of it that the checks must reject.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { hitRowsOf } from '../src/lib/columnHits.js';

const file = new URL('../src/lib/columnHits.js', import.meta.url);
const src = readFileSync(file, 'utf8');
const load = async (text) => import(`data:text/javascript,${encodeURIComponent(text)}`);
const rows = [
  { table: 'c.s.orders', column: 'customer_segment', data_type: 'string' },
  { table: 'c.s.orders', column: 'segment', data_type: 'string' },
  { table: 'c.s.items', column: 'segment_code', data_type: 'int' },
  { table: 'c.s.items', column: 'my_segment_id', data_type: 'int' },
];
// The rule: every listed row is a matching column that leads with the column name, with its table beside it, nothing added.
function flatProblems(hits, input, text) {
  const bad = [];
  if (hits.length !== input.length) bad.push(`${hits.length} rows for ${input.length} matches`);
  for (const h of hits) {
    if (!h.column.toLowerCase().includes(text)) bad.push(`${h.column} does not match`);
    if (h.column === h.table || !h.table) bad.push('row leads with a table');
  }
  return bad;
}

test('REQ-384: the real list is one flat row per matching column, exact first, then starts-with, then contains', () => {
  const hits = hitRowsOf(rows, 'segment');
  assert.deepEqual(flatProblems(hits, rows, 'segment'), []);
  assert.deepEqual(hits.map((h) => h.column), ['segment', 'segment_code', 'customer_segment', 'my_segment_id']);
  assert.match(readFileSync(new URL('../src/components/DataFilters.jsx', import.meta.url), 'utf8'), /const hits = hitRowsOf\(answer\.rows, answer\.q \|\| ''\);/, 'the page lists exactly these hits');
});

test('REQ-384 must-keep: an empty answer lists nothing, and a type that is missing stays blank', () => {
  assert.deepEqual(hitRowsOf([], 'segment'), []);
  assert.equal(hitRowsOf([{ table: 'c.s.t', column: 'segment' }], 'segment')[0].type, '');
});

test('REQ-384 must-fail: a list that adds a table header row, or lists a non-matching column, is caught', async () => {
  const withHeader = (await load(src.replace('return hits.map(', "return [{ column: 'c.s.orders', table: 'c.s.orders', type: '', key: 'x', rank: 0, sameTables: [] }, ...hits].map("))).hitRowsOf;
  assert.ok(flatProblems(withHeader(rows, 'segment'), rows, 'segment').length > 0, 'a header row is seen');
  const everyColumn = [...rows, { table: 'c.s.items', column: 'item_id', data_type: 'int' }];
  assert.ok(flatProblems(hitRowsOf(everyColumn, 'segment'), rows, 'segment').length > 0, 'a column that does not match is seen');
  const unranked = (await load(src.replace('a.rank - b.rank ||', ''))).hitRowsOf;
  assert.notDeepEqual(unranked(rows, 'segment').map((h) => h.column), hitRowsOf(rows, 'segment').map((h) => h.column), 'dropping the ranking changes the order the test pins');
});
