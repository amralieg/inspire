// REQ-1471: walklib loads without playwright, so the 57 walk scripts that import it also load in the frontend unit suite (where only the pure helpers run).
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('walklib has no top-level playwright import; launch loads it on use', () => {
  const src = readFileSync(new URL('../walklib.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /^import[^\n]*from 'playwright'/m, 'a top-level import makes every importer need the package');
  assert.match(src, /await import\('playwright'\)/);
});

test('walk529 (imports APP from walklib) loads without playwright', async () => {
  const lib = await import('../walklib.mjs');
  assert.equal(typeof lib.launch, 'function');
});
