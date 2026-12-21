import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const here = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
// REQ-046: a fixed default use case id (N01-U01) 404s in every real session, whose ids are AI<nnn>UC<nnn>.
for (const f of ['walk046.mjs', 'lifecycle.mjs']) {
  test(`must fail: ${f} never defaults to a fixed use case id`, () => {
    const s = here(f);
    assert.doesNotMatch(s, /N01-U01/);
    assert.match(s, /if \(!a\.uc\)/);
  });
}
