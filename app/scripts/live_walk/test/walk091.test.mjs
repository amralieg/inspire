import test from 'node:test'; import assert from 'node:assert/strict';
import { BUILD_TAB } from '../walk091.mjs';
// REQ-091: the live nav reads "04 Build"; the old /^Build/ matched nothing and the walk timed out on the tab click (run 969756274503951).
test('REQ-091 walk: Build tab matcher accepts the numbered nav label', () => { assert.ok(BUILD_TAB.test('04 Build')); assert.ok(BUILD_TAB.test('Build')); });
test('REQ-091 walk: Build tab matcher rejects Build MVP', () => { assert.ok(!BUILD_TAB.test('Build MVP')); assert.ok(!BUILD_TAB.test('04 Build MVP')); });
