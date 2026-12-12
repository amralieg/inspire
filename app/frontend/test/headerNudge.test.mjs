import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// REQ-553/554: static guard (no browser): the header renders the dismissible next-build nudge and the AI indicator.
const read = (f) => readFileSync(new URL(`../src/components/${f}`, import.meta.url), 'utf8');

test('the header mounts the dismissible next-build nudge outside the layout bar', () => {
  const h = read('Header.jsx');
  assert.match(h, /<NextBuildNudge next=\{nextBuild\}/);
  assert.match(h, /data-ai-status=/);
});

test('the nudge is not a modal, has a dismiss button and remembers the dismissal', () => {
  const n = read('NextBuildNudge.jsx');
  assert.match(n, /data-next-build-dismiss/);
  assert.match(n, /localStorage\.setItem/);
  assert.doesNotMatch(n, /role="dialog"|aria-modal/);
});

test('App feeds the header nudge: it passes nextBuild from the build rows and refreshes after a build', () => {
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const impl = readFileSync(new URL('../src/pages/ImplementPage.jsx', import.meta.url), 'utf8');
  assert.match(app, /<Header[\s\S]*?nextBuild=\{nextBuild\}[\s\S]*?onOpenNextBuild=/);
  assert.match(app, /useBuildRows\(/);
  assert.match(app, /onBuilt=\{\(\) => setBuiltTick/);
  assert.match(impl, /onBuilt\?\.\(\)/);
});
