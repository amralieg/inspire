import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const SRC = new URL('../src/', import.meta.url).pathname;
const BANNER = /Refine its score|refine[ -]?banner/i;
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const hits = (dir) => walk(dir).filter((f) => /\.(jsx?|mjs)$/.test(f) && BANNER.test(fs.readFileSync(f, 'utf8')));

test('REQ-452-status: no refine banner exists in the frontend, so closing the value dialog cannot flood it (REQ-523 removed it) (must-keep)', () => {
  assert.deepEqual(hits(SRC), []);
});

test('REQ-452-status: a copy of the real card source with the banner added is caught (must-fail planted)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'r452-'));
  fs.copyFileSync(path.join(SRC, 'components/UseCaseCard.jsx'), path.join(dir, 'UseCaseCard.jsx'));
  assert.deepEqual(hits(dir), []);
  fs.appendFileSync(path.join(dir, 'UseCaseCard.jsx'), "\nconst b = 'Refine its score to 9 so the order follows the value?';\n");
  assert.equal(hits(dir).length, 1);
});
