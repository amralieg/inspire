import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/components/ValueBigNumber.jsx', import.meta.url), 'utf8');

test('REQ-1540: the trust line reads as plain English for one number', () => {
  assert.doesNotMatch(src, /numbers come from your data/);
  assert.match(src, /'number comes'/);
});
