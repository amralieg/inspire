import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { findScope } from '../src/lib/startWizard.js';

test('REQ-577: Find suitable data looks only in ticked catalogs the person can read, and in every readable catalog when none is ticked', () => {
  assert.deepEqual(findScope(['a', 'gone'], ['a', 'b']), ['a']);
  assert.deepEqual(findScope([], ['a', 'b']), ['a', 'b']);
  assert.deepEqual(findScope(['gone'], ['a', 'b']), ['a', 'b']);
  assert.deepEqual(findScope(['a'], []), []);
});

test('REQ-577: the Find suitable for me button scopes the run through findScope', () => {
  const src = fs.readFileSync(new URL('../src/components/startWizard/FindDataStep.jsx', import.meta.url), 'utf8');
  assert.match(src, /scopeCatalogs: findScope\(picked, accessible\)/);
});
