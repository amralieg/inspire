import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

async function load() {
  const entry = path.resolve(import.meta.dirname, '../../src/components/monitor/StageDurationsDialog.jsx');
  const out = await build({ entryPoints: [entry], bundle: true, write: false, format: 'esm', platform: 'node', jsx: 'automatic', packages: 'external', loader: { '.js': 'jsx' } });
  const dir = path.resolve(import.meta.dirname, '../../node_modules/.cache');
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `req1555-${process.pid}.mjs`);
  fs.writeFileSync(file, out.outputFiles[0].text);
  try { return await import(pathToFileURL(file).href); } finally { fs.rmSync(file, { force: true }); }
}

const at = (min) => new Date(Date.UTC(2026, 11, 20, 10, 0, 0) + min * 60000).toISOString();
const step = (stage_name, min) => ({ stage_name, last_updated: at(min) });

test('REQ-1555 a stage with idle gaps reports busy time, not first-to-last', async () => {
  const { stageDurationsOf } = await load();
  const rows = stageDurationsOf([step('Review', 0), step('Review', 0.5), step('Review', 47), step('Review', 47.5)]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].ms, 60000);
});

test('REQ-1555 a stage written continuously counts the whole span', async () => {
  const { stageDurationsOf } = await load();
  const rows = stageDurationsOf([step('Review', 0), step('Review', 1), step('Review', 2)]);
  assert.equal(rows[0].ms, 120000);
});
