// REQ-512b, REQ-512d, REQ-512f, REQ-516-note (Amr, features): Review row and run box. Node-level proofs of what dev already does; the layout
// itself is proven by test/ui/c43ReviewRowLayout and c47ReviewLayout (browser, CI) and the live walks owed in app/scripts/live_walk.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { compareNullsLast, sortedColumn } from '../../src/lib/reviewFigures.js';
import { METRIC_STYLE } from '../../src/lib/metricStyle.js';

const src = (p) => readFileSync(new URL(`../../src/${p}`, import.meta.url), 'utf8');

test('REQ-512f: the Docs column sorts the use cases that have docs first, the second click reverses, rows without docs stay last', () => {
  const rows = [{ n: 'a', docs_generated_at: null }, { n: 'b', docs_generated_at: '2026-11-20T10:00:00Z' }, { n: 'c', docs_generated_at: '2026-11-22T10:00:00Z' }];
  const cmp = (x, y) => compareNullsLast(x.docs_generated_at || null, y.docs_generated_at || null, 1);
  const up = sortedColumn(rows, cmp, 'asc').map((r) => r.n);
  assert.equal(up.at(-1), 'a', 'a row without docs sorts last');
  assert.deepEqual(up.slice(0, 2), ['b', 'c']);
  assert.equal(sortedColumn(rows, cmp, 'desc')[0].n, 'a', 'the second click reverses');
  // must-keep: the page wires the column to this comparator and the row shows the "Docs made" mark
  assert.match(src('pages/ResultsPage.jsx'), /docs: \(a, b\) => compareNullsLast\(a\.docs_generated_at/);
  assert.match(src('components/results/UseCaseRow.jsx'), /data-docs-made/);
});

test('REQ-516-note: the value box is red and the score box is another colour (blue), never red', () => {
  assert.match(METRIC_STYLE.value.box, /db-red/);
  assert.doesNotMatch(METRIC_STYLE.score.box, /red/);
  assert.match(METRIC_STYLE.score.box, /info/);
});

test('REQ-512d: Review has no Build next section; the run box carries the run name and the run total value', () => {
  const page = src('pages/ResultsPage.jsx');
  assert.doesNotMatch(page, /import[^\n]*BuildNext/, 'ResultsPage does not mount the Build next section');
  assert.match(src('components/results/RunHeader.jsx') + page, /data-run-total-value/);
});

test('REQ-512b: each row has the value or Calculate-value box, the score box, Build MVP and Strategy Docs actions, and an inline name editor', () => {
  const row = src('components/results/UseCaseRow.jsx');
  for (const m of [/ValueBox/, /InspireScoreBadge/, /Strategy Docs/, /Build MVP/, /UseCaseNameEditor|onRename/]) assert.match(row, m);
  assert.match(src('components/ValueBox.jsx'), /Calculate value/);
});
