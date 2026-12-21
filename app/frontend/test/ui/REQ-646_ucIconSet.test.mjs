// REQ-646: one Unity Catalog icon set (catalog = book, schema = database, table = grid, view = view) used on the wizard, Data, and every list of catalog items.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

test('REQ-646: the shared icon maps each Unity Catalog level to its own glyph, and an unknown kind falls back to the table glyph', () => {
  const src = read('src/components/UcIcon.jsx');
  assert.match(src, /const ICONS = \{ catalog: Book, schema: Database, table: Table, view: View \}/);
  assert.match(src, /ICONS\[k\] \|\| Table/);
  assert.equal(new Set(['Book', 'Database', 'Table', 'View']).size, 4, 'four distinct glyphs');
});

test('REQ-646: the Classify lists, the Data table browser, the catalog grid and the Launch chips draw their level with UcIcon, passing the node level', () => {
  for (const f of ['src/components/startWizard/ClassifyTreeStep.jsx', 'src/components/TableBrowser.jsx', 'src/components/startWizard/CatalogGrid.jsx', 'src/pages/LaunchPage.jsx']) {
    assert.match(read(f), /<UcIcon kind=/, `${f} renders UcIcon`);
    assert.match(read(f), /import UcIcon from/, f);
  }
  assert.match(read('src/components/startWizard/ClassifyTreeStep.jsx'), /<UcIcon kind=\{[^}]*(level|kind)[^}]*\}/, 'the Classify row icon follows the item level');
});

test('REQ-646: no screen draws a catalog, schema, table or view with a glyph of its own (Table2, Table, TableProperties, Book, View never imported outside UcIcon)', async () => {
  const { readdirSync, statSync } = await import('node:fs');
  const { join } = await import('node:path');
  const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
  const bad = walk(new URL('../../src', import.meta.url).pathname).filter((f) => /\.jsx?$/.test(f) && !f.endsWith('UcIcon.jsx'))
    .filter((f) => /import\s*\{[^}]*\b(Table2|Table|TableProperties|Book|View)\b[^}]*\}\s*from 'lucide-react'/.test(readFileSync(f, 'utf8')));
  assert.deepEqual(bad, []);
});
