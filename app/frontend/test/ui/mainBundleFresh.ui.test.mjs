import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

// REQ-066: the committed dist can lag the source, so build the source fresh and hold the main file to the real margin.
const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const MAIN_BUDGET = 1_300_000;
const MIN_MARGIN = 100_000;

test('REQ-066: a fresh build of the source keeps the main Inspire App file at least 100 KB under its 1,300,000-byte budget', { timeout: 300000 }, async () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'inspire-req066-'));
  try {
    process.env.NODE_ENV = 'production';
    await build({ root: frontend, mode: 'production', logLevel: 'silent', build: { outDir: out, emptyOutDir: true } });
    const main = fs.readFileSync(path.join(out, 'index.html'), 'utf8').match(/assets\/(index-[A-Za-z0-9_-]+\.js)/)[1];
    const size = fs.statSync(path.join(out, 'assets', main)).size;
    assert.ok(MAIN_BUDGET - size >= MIN_MARGIN, `fresh main file ${main} is ${size} B, margin ${MAIN_BUDGET - size} B, need ${MIN_MARGIN}`);
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
});
