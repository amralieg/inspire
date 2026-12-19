import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ordered } from '../walk512f.mjs';
test('REQ-512f ordered: docs-made first / last, and a mixed list fails', () => {
  assert.equal(ordered([true, true, false], 'first'), true);
  assert.equal(ordered([false, true], 'first'), false);
  assert.equal(ordered([false, false, true], 'last'), true);
  assert.equal(ordered([true, false], 'last'), false);
});
test('REQ-512f: journey_docs --single-only skips the overall documents, which mark every row docs-made', () => {
  const src = readFileSync(new URL('../journey_docs.mjs', import.meta.url), 'utf8');
  assert.match(src, /!a\['read-only'\] && !a\['single-only'\]\) await generate\(c1, 'D02_overall'/);
});
