// REQ-646: catalog, schema, table and view icons come from the one shared UcIcon on every screen; no screen imports Table2 or draws its own table glyph.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const walk = (d) => readdirSync(d).flatMap((f) => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const files = walk('src').filter((f) => f.endsWith('.jsx') && !f.endsWith('UcIcon.jsx'));

test('REQ-646: no screen imports its own table, book or view icon from lucide-react', () => {
  const own = files.filter((f) => /import\s*\{[^}]*\b(Table2|Table|TableProperties|Book|View)\b[^}]*\}\s*from 'lucide-react'/.test(readFileSync(f, 'utf8')));
  assert.deepEqual(own, []);
});

test('REQ-646: the scope and result-place screens use UcIcon for catalog, schema and table', () => {
  for (const f of ['src/components/startWizard/ScopeStep.jsx', 'src/pages/ImplementWizard.jsx']) {
    assert.match(readFileSync(f, 'utf8'), /import UcIcon from/, f);
  }
  assert.doesNotMatch(readFileSync('src/components/startWizard/ScopeStep.jsx', 'utf8'), /icon: Database/);
});

test('REQ-646: the schema glyph (lucide Database) is not reused for other things; only UcIcon and the Inspire-database and demo-schema fields (schemas) import it', () => {
  const own = files.filter((f) => /import\s*\{[^}]*\bDatabase\b[^}]*\}\s*from 'lucide-react'/.test(readFileSync(f, 'utf8')));
  assert.deepEqual(own, ['src/components/SettingsPanel.jsx', 'src/pages/GenerateDataPage.jsx', 'src/pages/LaunchPage.jsx', 'src/pages/ResultsPage.jsx', 'src/pages/SetupWizard.jsx']);
  assert.doesNotMatch(readFileSync('src/pages/LaunchPage.jsx', 'utf8'), /label="Unity Catalog Metadata"[^>]*icon=\{Database\}/);
});

test('REQ-646: UcIcon maps catalog to Book, schema to Database, table to Table and view to View, as Unity Catalog Explorer draws them', () => {
  const src = readFileSync('src/components/UcIcon.jsx', 'utf8');
  assert.match(src, /const ICONS = \{ catalog: Book, schema: Database, table: Table, view: View \};/);
  assert.match(src, /ICONS\[k\] \|\| Table/, 'an unknown kind falls back to the table glyph');
});
