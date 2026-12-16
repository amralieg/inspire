import test from 'node:test'; import assert from 'node:assert/strict';
import { viewportArg } from '../walkpick.mjs';
const K = { desktop: 1, laptop: 1, phone: 1 };
test('--vp picks the main cell viewport', () => {
  assert.equal(viewportArg({ vp: 'laptop' }, K), 'laptop');
  assert.equal(viewportArg({}, K), 'desktop');
});
test('an unknown --vp throws', () => assert.throws(() => viewportArg({ vp: 'tablet' }, K), /unknown --vp/));
test('journey_docs.mjs reads --vp (no hard-coded desktop main cell)', async () => {
  const { readFileSync } = await import('node:fs');
  const s = readFileSync(new URL('../journey_docs.mjs', import.meta.url), 'utf8');
  assert.match(s, /viewportArg\(a, VIEWPORTS\)/); assert.doesNotMatch(s, /newCtx\('desktop'/);
});
