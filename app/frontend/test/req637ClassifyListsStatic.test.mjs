// REQ-637/638: Classify renders two lists, Included and Excluded, each with Select all / Deselect all; every item shows its reason; an empty Excluded says why.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/components/startWizard/ClassifyTreeStep.jsx', import.meta.url), 'utf8');

test('REQ-637: both an Included and an Excluded list are rendered, side by side', () => {
  assert.match(src, /side === 'in' \? 'Included' : 'Excluded'/);
  assert.match(src, /listOf\('in'/);
  assert.match(src, /listOf\('out'/);
});

test('REQ-637: each list has Select all and Deselect all', () => {
  assert.match(src, /mark\(all, true\)\}>Select all</);
  assert.match(src, /mark\(all, false\)\}>Deselect all</);
});

test('REQ-638: every item shows its reason and an empty Excluded list explains why', () => {
  assert.match(src, /data-tree-reason[^>]*>\{n\.reason\}/);
  assert.match(src, /data-tree-out-empty[^>]*>Nothing is left out because/);
});
