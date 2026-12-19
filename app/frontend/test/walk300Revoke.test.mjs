// REQ-300: the hook walk must also revoke catalog-level SELECT, or the App SP keeps reading the tables and the permission dialog never opens.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../scripts/live_walk/walk300_408.mjs', import.meta.url), 'utf8');
test('REQ-300: walk300_408 revokes and restores catalog SELECT of the App SP', () => {
  assert.match(src, /REVOKE SELECT ON CATALOG \$\{CAT\} FROM/);
  assert.match(src, /GRANT SELECT ON CATALOG \$\{CAT\} TO/);
});
test('REQ-300: walk300_408 restores the grants once after the last viewport', () => {
  assert.match(src, /await browser\.close\(\); if \(REVOKE_SP\) res\.restored = await regrant\(\)/);
});
