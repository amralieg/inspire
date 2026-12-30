// REQ-066 row guard: the main JS bundle stays under 1,300,000 bytes with at least 100,000 bytes of margin (the limit is never raised).
// Must-fail: a planted dist whose entry file is over the budget fails the check. Must-keep: the real committed dist passes it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BUDGET = 1_300_000;
const MARGIN = 100_000;
const REAL_DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');

function mainBundleProblem(dist) {
  const entry = fs.readFileSync(path.join(dist, 'index.html'), 'utf8').match(/assets\/(index-[A-Za-z0-9_-]+\.js)/)?.[1];
  if (!entry) return 'no entry file in index.html';
  const size = fs.statSync(path.join(dist, 'assets', entry)).size;
  return BUDGET - size >= MARGIN ? '' : `${entry} is ${size} B, margin ${BUDGET - size} B, need ${MARGIN}`;
}

function plantedDist(bytes) {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'req066-'));
  fs.mkdirSync(path.join(dist, 'assets'));
  fs.writeFileSync(path.join(dist, 'index.html'), '<script src="/assets/index-PLANTED.js"></script>');
  fs.writeFileSync(path.join(dist, 'assets', 'index-PLANTED.js'), Buffer.alloc(bytes));
  return dist;
}

test('REQ-066 must-fail: an entry over the budget, or inside the margin, is caught', () => {
  assert.match(mainBundleProblem(plantedDist(1_350_000)), /margin/);
  assert.match(mainBundleProblem(plantedDist(1_250_000)), /margin/);
});

test('REQ-066 must-keep: a small entry passes, and so does the real dist', () => {
  assert.equal(mainBundleProblem(plantedDist(500_000)), '');
  assert.equal(mainBundleProblem(REAL_DIST), '');
});
