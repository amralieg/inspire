import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const scripts = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).scripts;
const perTest = (cmd) => Number((/--test-timeout=(\d+)/.exec(cmd) || [])[1] || 0);

test('REQ-1227 must-fail: a UI test command with no timeout or 120 s is caught', () => {
  assert.ok(perTest('node --test x') <= 120000);
  assert.ok(perTest('node --test --test-timeout=120000 x') <= 120000);
});

test('REQ-1227 must-keep: test:ui gives loaded shards more than 120 s per test', () => {
  assert.ok(perTest(scripts['test:ui']) > 120000, 'test:ui per-test timeout must exceed 120000 ms');
});
