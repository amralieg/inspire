const test = require('node:test');
const assert = require('node:assert/strict');
const { columnSearchStatements, mergeColumnHits, COLUMN_SEARCH_LIMIT } = require('../lib/dataManagement');

// REQ-370 (1): a whole-catalog pick is searched with one statement, whatever its table count (no 40-table cap, no per-table read).
test('REQ-370: a whole-catalog pick of 550 tables is one statement with no table list; a narrowed pick stays narrowed', () => {
  const whole = columnSearchStatements({ catalogs: ['main'], schemas: [], tables: [] }, 'brand');
  assert.equal(whole.length, 1);
  assert.match(whole[0].statement.sql, /\(TRUE\)/);
  assert.doesNotMatch(whole[0].statement.sql, /table_name = lower/);
  const tables = Array.from({ length: 550 }, (_, i) => `main.s.t${i}`);
  const narrow = columnSearchStatements({ catalogs: [], schemas: [], tables }, 'brand');
  assert.equal(narrow.length, 1, 'still one statement per catalog');
  assert.doesNotMatch(narrow[0].statement.sql, /\(TRUE\)/);
});

// REQ-370 (1): the answer is capped by hits, never by tables searched; the total still counts every match.
test('REQ-370: hits are capped at the limit, the total counts every match', () => {
  const rows = Array.from({ length: COLUMN_SEARCH_LIMIT + 50 }, (_, i) => ({ table_schema: 's', table_name: `t${i}`, column_name: 'brand', data_type: 'STRING', total: COLUMN_SEARCH_LIMIT + 50 }));
  const got = mergeColumnHits([{ catalog: 'main', rows }]);
  assert.equal(got.hits.length, COLUMN_SEARCH_LIMIT);
  assert.equal(got.total, COLUMN_SEARCH_LIMIT + 50);
});

// REQ-362, REQ-376: links across many tables are all kept; a reverse or duplicate is one link; Remove drops a person's own link only.
test('REQ-362/376: many links across tables are restored once each, and Remove drops a person link but flags a suggestion', async () => {
  const lib = await import('../../frontend/src/lib/tableRelationships.js');
  const side = (t, c) => ({ table: `main.s.${t}`, column: c });
  const links = [
    { from: side('orders', 'customer_id'), to: side('customers', 'customer_id'), source: 'person' },
    { from: side('refunds', 'order_id'), to: side('orders', 'order_id'), source: 'person' },
    { from: side('customers', 'customer_id'), to: side('orders', 'customer_id'), source: 'person' }, // reverse of the first
  ];
  const kept = lib.restoredRelationshipList(links);
  assert.equal(kept.length, 2, 'the reverse of a link is not a second link');
  const suggested = { from: side('items', 'order_id'), to: side('orders', 'order_id'), source: 'declared key' };
  const after = lib.removeLink([...kept, suggested], kept[0]);
  assert.equal(after.length, 2, 'the person link is gone');
  assert.equal((await Promise.resolve(lib.removeLink([...kept, suggested], suggested))).find((l) => l.removed)?.source, 'declared key');
  assert.equal(lib.removeLink(kept, kept[1]).length, 1, 'other links keep');
});
