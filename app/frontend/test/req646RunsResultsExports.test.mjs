import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Book, Database, Table, View } from 'lucide-react';
import { ICONS } from '../src/lib/docgen/designs/icons.js';

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');
const cls = (C) => renderToStaticMarkup(createElement(C)).match(/lucide-([a-z0-9-]+)/)[1];

test('REQ-646 UcIcon maps catalog, schema, table and view to the Unity Catalog book, database, table and view glyphs', () => {
  const src = read('components/UcIcon.jsx');
  assert.match(src, /const ICONS = \{ catalog: Book, schema: Database, table: Table, view: View \};/);
  assert.deepEqual([Book, Database, Table, View].map(cls), ['book', 'database', 'table', 'view']);
});

test('REQ-646 the Runs tables list draws each table with UcIcon kind table', () => {
  const src = read('components/startWizard/RunTables.jsx');
  assert.match(src, /import UcIcon from '\.\.\/UcIcon(\.jsx)?'/);
  assert.match(src, /<UcIcon kind="table"/);
});

test('REQ-646 the Results overview Use cases panel draws no table glyph', () => {
  const src = read('components/results/ResultsOverview.jsx');
  const imported = src.match(/import\s*\{([^}]*)\}\s*from 'lucide-react'/)[1].split(',').map((s) => s.trim());
  assert.deepEqual(imported.filter((n) => /^(Table2?|TableProperties|Grid3x3|Sheet|View)$/.test(n)), []);
  assert.match(src, /id: 'table', label: 'Use cases', icon: ListChecks/);
});

test('REQ-646 the export icon set is non-empty and carries no table, book or view glyph', () => {
  const keys = Object.keys(ICONS);
  assert.ok(keys.length > 10);
  assert.deepEqual(keys.filter((k) => /^(table|table-2|book|view|sheet|grid)/.test(k)), []);
});
