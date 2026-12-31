import test from 'node:test'; import assert from 'node:assert/strict';
import { BUILD_TAB } from '../walk091.mjs';
// REQ-091: the live nav reads "04 Build"; the old /^Build/ matched nothing and the walk timed out on the tab click (run 969756274503951).
test('REQ-091 walk: Build tab matcher accepts the numbered nav label', () => { assert.ok(BUILD_TAB.test('04 Build')); assert.ok(BUILD_TAB.test('Build')); });
test('REQ-091 walk: Build tab matcher rejects Build MVP', () => { assert.ok(!BUILD_TAB.test('Build MVP')); assert.ok(!BUILD_TAB.test('04 Build MVP')); });
import { railOf } from '../walk091.mjs';
// REQ-091: run 950265128475032 FAILED "the build WITHOUT an App is still listed" because the title was searched page-wide (detail panel of the selected build), not in the list.
test('REQ-091 walk: build titles are looked up inside the Use cases nav only', () => {
  const calls = []; const page = { getByRole: (role, o) => { calls.push([role, o.name]); return 'rail'; } };
  assert.equal(railOf(page), 'rail'); assert.deepEqual(calls, [['navigation', 'Use cases']]);
});
