// REQ-646: the shared UcIcon maps catalog, schema, table and view to four distinct Unity Catalog Explorer glyphs, falls back to table, and is decorative.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync('src/components/UcIcon.jsx', 'utf8');
const map = Object.fromEntries([...src.match(/const ICONS = \{([^}]*)\}/)[1].matchAll(/(\w+):\s*(\w+)/g)].map((m) => [m[1], m[2]]));

test('REQ-646: catalog, schema, table and view each map to their own glyph (Book, Database, Table, View)', () => {
  assert.deepEqual(map, { catalog: 'Book', schema: 'Database', table: 'Table', view: 'View' });
  assert.equal(new Set(Object.values(map)).size, 4, 'no two levels share a glyph');
});

test('REQ-646: an unknown or missing kind falls back to the table glyph and the icon stays decorative and tagged (must-keep)', () => {
  assert.match(src, /String\(kind \|\| 'table'\)\.toLowerCase\(\)/);
  assert.match(src, /ICONS\[k\] \|\| Table/);
  assert.match(src, /aria-hidden/);
  assert.match(src, /data-uc-icon=\{k\}/);
});

test('REQ-646: every glyph UcIcon uses is imported from lucide-react and nothing else draws a level glyph', () => {
  const imp = src.match(/import \{([^}]*)\} from 'lucide-react'/)[1].split(',').map((s) => s.trim()).sort();
  assert.deepEqual(imp, ['Book', 'Database', 'Table', 'View']);
});
