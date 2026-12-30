// REQ-385 (Amr, 16 Nov): each result row reads <..>.<table>.<column>; <..> is catalog.schema, shown when a row is expanded, and a
// "Collapse names" box (ticked by default) collapses or expands every row. Runs nameParts (the call site in DataFilters.jsx HitRow).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nameParts } from '../src/lib/columnHits.js';

const source = readFileSync(new URL('../src/components/DataFilters.jsx', import.meta.url), 'utf8');
const dotted = (p) => `${p.head}.${p.table}.${p.column}`;

test('REQ-385: a collapsed row reads <..>.table.column and an expanded row reads catalog.schema.table.column', () => {
  assert.equal(dotted(nameParts('main.sales.orders', 'segment', true)), '<..>.orders.segment');
  assert.equal(dotted(nameParts('main.sales.orders', 'segment', false)), 'main.sales.orders.segment');
});

test('REQ-385 must-keep: the column part is the column as given, and a table with no schema part still reads', () => {
  assert.equal(nameParts('c.s.t', 'Segment_Id', true).column, 'Segment_Id');
  assert.equal(dotted(nameParts('t', 'x', false)), '.t.x'); // no catalog.schema: an empty head, never a throw
});

test('REQ-385 must-fail: a row that ignores the collapse choice, or keeps the full name when collapsed, is caught', async () => {
  const hitsSrc = readFileSync(new URL('../src/lib/columnHits.js', import.meta.url), 'utf8');
  const mutated = hitsSrc.replace('head: collapsed ? COLLAPSED_HEAD : prefixOf(table)', 'head: prefixOf(table)')
    .replace(/from\s+(['"])(\.\.?\/[^'"]+)\1/g, (_, q, rel) => `from ${q}${new URL(rel, new URL('../src/lib/columnHits.js', import.meta.url))}${q}`);
  assert.notEqual(mutated, hitsSrc, 'the mutant was planted');
  assert.doesNotMatch(mutated, /from\s+['"]\.\.?\//, 'every relative import of the mutant resolves from its data: URL');
  const { nameParts: ignoring } = await import(`data:text/javascript,${encodeURIComponent(mutated)}`);
  const collapsedOk = (fn) => dotted(fn('main.sales.orders', 'segment', true)) === '<..>.orders.segment';
  assert.equal(collapsedOk(nameParts), true, 'the real function passes the check');
  assert.equal(collapsedOk(ignoring), false, 'collapsed row would still show the full name');
});

test('REQ-385: HitRow takes its <..> text from nameParts, and the Collapse names box starts ticked unless the person unticked it', () => {
  assert.match(source, /nameParts\(hit\.table, name, collapsed\)\.head/);
  assert.match(source, /localStorage\.getItem\(COLLAPSE_KEY\) !== '0'/, 'default is ticked');
  assert.match(source, /aria-label="Collapse names" checked=\{collapseNames\}/);
  assert.match(source, /nameOverrides\[`\$\{hit\.table\}\\u0000\$\{hit\.column\}`\] \?\? collapseNames/, 'a click on <..> overrides one row, else the box decides');
});
