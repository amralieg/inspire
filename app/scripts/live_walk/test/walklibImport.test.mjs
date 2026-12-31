// REQ-0048: the frontend unit suite imports walk helpers; walklib must not need the browser package at import time (it is loaded in launch()).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('walklib loads without the playwright package: no static import of it', () => {
  const src = readFileSync(new URL('../walklib.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(src, new RegExp("^import[^\\n]*from '" + "playwright'", "m"));
  assert.match(src, /await import\('playwright'\)/);
});
