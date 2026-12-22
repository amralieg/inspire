// REQ-619: with 500+ use cases the Overview table mounts one page of rows and a button for the rest, so the page loads.
import test from 'node:test';
import assert from 'node:assert/strict';
import { OVERVIEW_PAGE, rowWindow } from '../src/lib/overviewRows.js';

test('REQ-619: 600 rows mount one page; the rest wait behind Show more, and more pages grow the window', () => {
  const rows = Array.from({ length: 600 }, (_, i) => i);
  const first = rowWindow(rows, OVERVIEW_PAGE);
  assert.equal(first.rows.length, OVERVIEW_PAGE);
  assert.equal(first.hidden, 600 - OVERVIEW_PAGE);
  const next = rowWindow(rows, OVERVIEW_PAGE * 2);
  assert.deepEqual([next.rows.length, next.hidden], [OVERVIEW_PAGE * 2, 600 - OVERVIEW_PAGE * 2]);
});

test('REQ-619 must-keep: a short list is shown whole with nothing hidden, and a bad input is an empty list', () => {
  assert.deepEqual(rowWindow([1, 2, 3]), { rows: [1, 2, 3], hidden: 0 });
  assert.deepEqual(rowWindow(null), { rows: [], hidden: 0 });
});
