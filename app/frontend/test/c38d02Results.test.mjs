// C36-W3-01 (d02_1): double-click on a row name opens the name input, same gate as the pencil.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { sortedColumn } from '../src/lib/reviewFigures.js';

const row = readFileSync(new URL('../src/components/results/UseCaseRow.jsx', import.meta.url), 'utf8');

test('C36-W3-01: double-click on [data-row-name] starts the rename only when the row can be renamed', () => {
  const h3 = row.match(/<h3 data-row-name=""[^>]*>/)[0];
  assert.match(h3, /onDoubleClick=\{[^}]*rename\.canRename[^}]*rename\.start/);
});

test('RC7W-W3-07: two clicks on Score sort descending (already shipped: sortedColumn reverses on desc)', () => {
  const rows = [{ s: 1 }, { s: 3 }, { s: 2 }];
  const cmp = (a, b) => a.s - b.s;
  assert.deepEqual(sortedColumn(rows, cmp, 'asc').map((r) => r.s), [1, 2, 3]);
  assert.deepEqual(sortedColumn(rows, cmp, 'desc').map((r) => r.s), [3, 2, 1]);
});
