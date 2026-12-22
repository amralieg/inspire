import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REAL = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'dist');
const BUDGET = 1_300_000;
const margin = (dir) => {
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const src = /<script[^>]+type="module"[^>]+src="([^"]+)"/.exec(html)?.[1] || /src="([^"]+\.js)"/.exec(html)[1];
  return BUDGET - fs.statSync(path.join(dir, src.replace(/^\//, ''))).size;
};
const planted = (bytes) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'req066-'));
  fs.mkdirSync(path.join(dir, 'assets'));
  fs.writeFileSync(path.join(dir, 'assets', 'index-x.js'), Buffer.alloc(bytes, 97));
  fs.writeFileSync(path.join(dir, 'index.html'), '<script type="module" crossorigin src="/assets/index-x.js"></script>');
  return dir;
};

test('REQ-066: must-fail: a planted main file of 1,250,000 bytes leaves under 100 KB margin and is caught', () => {
  assert.ok(margin(planted(1_250_000)) < 100_000);
});

test('REQ-066: must-keep: a planted 600,000-byte main file passes the same margin check', () => {
  assert.ok(margin(planted(600_000)) >= 100_000);
});

test('REQ-066: must-keep: the real built main file keeps at least 100 KB under the 1,300,000-byte budget', () => {
  assert.ok(margin(REAL) >= 100_000, `margin ${margin(REAL)} B`);
});
