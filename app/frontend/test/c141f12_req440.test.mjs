import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = new URL('../', import.meta.url).pathname;

async function loadBoxModel() {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'req440-'));
  const out = await build({ stdin: { contents: "export { boxModel } from './src/components/ValueBox.jsx';", resolveDir: root, loader: 'js' },
    bundle: true, write: false, format: 'esm', platform: 'node', jsx: 'automatic', loader: { '.js': 'jsx' }, logLevel: 'silent' });
  const file = path.join(dir, 'box.mjs');
  writeFileSync(file, out.outputFiles[0].text);
  try { return (await import(pathToFileURL(file).href)).boxModel; } finally { rmSync(dir, { recursive: true, force: true }); }
}

test('REQ-440 the MVP measured money shows as the measured value of the use case', async () => {
  const boxModel = await loadBoxModel();
  const m = boxModel({ summary: { status: 'measured', verb: 'SAVE', amount: 1200, currency: 'USD' } });
  assert.equal(m.state, 'measured');
  assert.equal(m.amount, 1200);
});

test('REQ-440 a measured status without an amount never shows a measured 0 and keeps the saved value', async () => {
  const boxModel = await loadBoxModel();
  const yearly = { verb: 'SAVE', calculated: true, total: { unit: 'USD', amount: 500 } };
  const m = boxModel({ yearly, summary: { status: 'measured', verb: 'SAVE', amount: null, currency: 'USD' } });
  assert.notEqual(m.state, 'measured');
  assert.equal(m.amount, 500);
});
