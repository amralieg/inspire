// REQ-612 walker: the Describe focus words must match a column of the fixture tables (tier, region), and a missing "Edit by hand" must name the Describe focus state.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../walk612.mjs', import.meta.url), 'utf8');

test('walk612 describes a filter the fixture columns can match', () => {
  assert.doesNotMatch(src, /brand/);
  assert.match(src, /only gold tier customers/);
});

test('walk612 names the Describe focus state when Edit by hand is missing', () => {
  assert.match(src, /Describe focus state=\$\{state\}/);
  assert.match(src, /_found\.png/);
});
