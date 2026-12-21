import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// REQ-046: a fixed default use case id (N01-U01) 404s in every real session, whose ids are AI<nnn>UC<nnn>.
test('must fail: walk046build.mjs never defaults to a fixed use case id', () => {
  const s = readFileSync(new URL('../walk046build.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(s, /N01-U01/);
  assert.match(s, /if \(!a\.uc\)/);
});
