// RC11K3-K05-02, RC11K3-K07-01: drawer Edit strip, no tofu glyph, chips that truncate, one-line picker names (class-level checks; the rect checks run in the serverless UI suite).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');

test('the drawer value box gives the Edit button its own strip, not a corner over the verb', () => {
  const src = read('components/ValueBox.jsx');
  assert.doesNotMatch(src, /-end-2\.5 -top-2\.5/);
  assert.match(src, /editable \? 'pt-8'/);
});

test('How we got this number uses an icon, not the U+24D8 glyph', () => {
  const src = read('components/ValueHow.jsx');
  assert.ok(!src.includes('ⓘ'));
  assert.match(src, /<Info size=\{14\}/); // L6c: the shared icon set is size 14
});

test('the Informational chip text truncates inside its chip', () => {
  assert.match(read('components/results/UseCaseRow.jsx'), /data-kind-informational[^\n]*<span className="truncate">\{KIND_INFORMATIONAL_LABEL\}/);
});

test('Launch picker names stay on one line with the full name in a tooltip', () => {
  const src = read('pages/LaunchPage.jsx');
  assert.ok(!src.includes('font-mono break-all'));
  assert.equal((src.match(/title=\{label\} className="min-w-0 truncate font-mono/g) || []).length, 2);
});
