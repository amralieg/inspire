import test from 'node:test'; import assert from 'node:assert/strict';
import { servedAssetsFailure } from '../servedAssets.mjs';
test('matching hash passes', () => assert.equal(servedAssetsFailure(['index-DCl4bUAC.js', 'index-X.css'], 'DCl4bUAC'), ''));
test('other build fails', () => assert.match(servedAssetsFailure(['index-OLD.js'], 'DCl4bUAC'), /do not contain build DCl4bUAC/));
test('no build or no assets fails', () => { assert.ok(servedAssetsFailure(['a.js'], '')); assert.ok(servedAssetsFailure([], 'x')); });
