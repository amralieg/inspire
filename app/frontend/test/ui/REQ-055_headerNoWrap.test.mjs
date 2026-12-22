import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../../src/components/Header.jsx', import.meta.url), 'utf8');

test('REQ-055: the header bar never wraps and can shrink inside its frame', () => {
  const bar = src.match(/<div className="([^"]*h-14[^"]*)">/);
  assert.ok(bar, 'header bar found');
  assert.match(bar[1], /\bflex-nowrap\b/);
  assert.match(bar[1], /\bmin-w-0\b/);
});
