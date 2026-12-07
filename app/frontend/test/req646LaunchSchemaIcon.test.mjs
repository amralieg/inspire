// REQ-646: the Launch summary draws a schema chip with the shared UcIcon schema glyph, never lucide Layers (Layers means domains and steps elsewhere).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync('src/pages/LaunchPage.jsx', 'utf8');
const chipLine = (word) => src.split('\n').find((l) => l.includes('<Chip') && l.includes(`'${word}'`));

test('REQ-646: the schema count chip uses UcIcon kind=schema', () => {
  const l = chipLine('schema');
  assert.ok(l, 'schema chip line exists');
  assert.match(l, /<UcIcon kind="schema"/);
  assert.doesNotMatch(l, /Layers/);
});

test('REQ-646: the catalog and table chips keep UcIcon (must-keep)', () => {
  assert.match(chipLine('catalog'), /<UcIcon kind="catalog"/);
  assert.match(chipLine('table'), /<UcIcon kind="table"/);
});
