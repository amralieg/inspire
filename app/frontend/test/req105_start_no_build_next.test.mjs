import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as pages from '../src/lib/runPages.js';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');

test('REQ-105 must-fail: a Start-page gate that admits Home is caught', () => {
  const admits = (gate, page) => gate(page);
  assert.equal(admits((p) => p === pages.HOME_PAGE || p === pages.BUILD_TAB, pages.HOME_PAGE), true);
});

test('REQ-105 must-keep: Build next shows on Build only, never on the Start page', () => {
  assert.equal(typeof pages.showsBuildNext, 'function');
  assert.equal(pages.showsBuildNext(pages.HOME_PAGE), false);
  assert.equal(pages.showsBuildNext(pages.BUILD_TAB), true);
  assert.match(app, /showsBuildNext\(page\) \? buildNextOf\(nudgeRows\)/);
  assert.doesNotMatch(app, /page === BUILD_TAB \? buildNextOf/);
});
