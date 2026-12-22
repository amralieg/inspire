import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const own = (s, tags) => tags.filter((t) => new RegExp(`<${t} [^>]*size=`).test(s));

test('REQ-646: Unity Catalog objects use the shared UcIcon, not their own glyph', () => {
  assert.deepEqual(own(src('components/TableBrowser.jsx'), ['Layers', 'Database', 'Table']), []);
  assert.deepEqual(own(src('pages/GenerateDataPage.jsx').split('MODE_ICON')[2] || src('pages/GenerateDataPage.jsx'), ['Database']).length, 0);
  assert.doesNotMatch(src('pages/LaunchPage.jsx'), /<Chip icon=\{<Database /);
  assert.match(src('pages/GenerateDataPage.jsx'), /<UcIcon kind="schema"/);
});
