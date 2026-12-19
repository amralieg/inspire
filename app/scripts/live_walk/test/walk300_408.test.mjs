// REQ-300 REQ-408: the walker must pick tables the way the CatalogGrid tree offers them, and the viewing identity must hold SELECT on the fixture.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../walk300_408.mjs', import.meta.url), 'utf8');
test('a readable table is a checkbox named by its full path, not a button', () => {
  assert.match(src, /const tableRow = [^\n]*getByRole\('checkbox', \{ name: full, exact: true \}\)/);
  assert.doesNotMatch(src, /button\[title=/);
});
test('regrant also grants the walk identity itself SELECT on the fixture schema', () => {
  const fn = src.slice(src.indexOf('async function regrant()'), src.indexOf('async function revokeHook'));
  assert.match(fn, /SELECT current_user\(\)/);
  assert.match(fn, /GRANT USE SCHEMA, SELECT ON SCHEMA [^\n]*TO \\`\$\{me\}\\`/);
});
