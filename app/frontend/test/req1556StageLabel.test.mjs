// REQ-1556: one display label per stage ("Use Case Generation"), shared by the Monitor and both dialogs through stageLabel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/lib/runPhases.js');
const load = async (source) => {
  const file = path.join(path.dirname(SRC), `runPhases.req1556-${process.pid}-${Math.random().toString(36).slice(2)}.js`);
  writeFileSync(file, source);
  try { return await import(pathToFileURL(file).href); } finally { rmSync(file); }
};

test('REQ-1556 must-fail: a stageLabel without the mapping keeps the two spellings apart', async () => {
  const planted = readFileSync(SRC, 'utf8').replace("'Use Cases Generation' ? 'Use Case Generation' : stage", "'Use Cases Generation' ? stage : stage");
  const { stageLabel } = await load(planted);
  assert.notEqual(stageLabel('Use Cases Generation'), stageLabel('Use Case Generation'));
});

test('REQ-1556 must-keep: both spellings map to one label, other stages and empty names pass through', async () => {
  const { stageLabel } = await load(readFileSync(SRC, 'utf8'));
  assert.equal(stageLabel('Use Cases Generation'), 'Use Case Generation');
  assert.equal(stageLabel('Use Case Generation'), 'Use Case Generation');
  assert.equal(stageLabel('Domain Mapping'), 'Domain Mapping');
  assert.equal(stageLabel(null), '');
});
