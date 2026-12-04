// REQ-791 / REQ-793 (c36_links2, T-791-01): the Links step merges and filters thousands of suggestions without an all-pairs scan in the browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mergeSuggestions, togetherOf } from '../src/lib/tableRelationships.js';

const N = 5047;
const tables = Array.from({ length: N }, (_, i) => `main.s${i % 60}.tbl${i}`);
const suggestions = Array.from({ length: 73389 }, (_, i) => ({ from: { table: tables[i % N], column: `c${i}` }, to: { table: tables[(i * 7 + 1) % N], column: 'id' }, source: 'matching column name' }));

test('REQ-791: 73,389 suggestions over 5,047 tables are filtered and merged in under 2 s, each once, in order', () => {
  const together = togetherOf(undefined, tables);
  const start = Date.now();
  const found = suggestions.filter((s) => together(s.from.table, s.to.table));
  const merged = mergeSuggestions([], [...found, found[0]], []);
  const ms = Date.now() - start;
  assert.equal(found.length, suggestions.length);
  assert.equal(merged.length, suggestions.length);
  assert.deepEqual(merged[5], suggestions[5]);
  assert.ok(ms < 2000, `took ${ms} ms`);
});

test('REQ-791: merge keeps what the person did: a link in either direction is one link, a removed one comes back removed', () => {
  const a = { from: { table: 't1', column: 'x' }, to: { table: 't2', column: 'y' } };
  const back = { from: a.to, to: a.from, source: 'declared key' };
  assert.equal(mergeSuggestions([{ ...a, source: 'user' }], [back], []).length, 1);
  const out = mergeSuggestions([], [{ ...a, source: 'name' }], [{ from: 't2.y', to: 't1.x' }]);
  assert.equal(out[0].removed, true);
  const together = togetherOf([['T1', 'T2'], ['t3']], []);
  assert.ok(together('t1', 'T2') && !together('t1', 't3'));
});
