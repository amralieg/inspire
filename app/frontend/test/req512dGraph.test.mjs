import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const graph = async (entry) => {
  const out = await build({ entryPoints: [entry], bundle: true, write: false, metafile: true, platform: 'node', format: 'esm', logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty', '.js': 'jsx', '.svg': 'empty', '.png': 'empty' }, packages: 'external', external: ['*.css'] });
  return Object.keys(out.metafile.inputs);
};
const hasBuildNext = (inputs) => inputs.some((file) => /components\/BuildNext\.jsx$/.test(file));

test('REQ-512d must-keep: the Review page module graph holds the run box and no Build next panel', async () => {
  const inputs = await graph(path.join(root, 'src/pages/ResultsPage.jsx'));
  assert.ok(inputs.some((file) => /components\/results\/RunHeader\.jsx$/.test(file)), 'the page mounts the run box');
  assert.equal(hasBuildNext(inputs), false);
});

test('REQ-512d must-fail: a Review page copy that imports Build next is caught', async () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'r512d-'));
  const planted = path.join(dir, 'planted.jsx');
  writeFileSync(planted, `import { BuildNextPanel } from ${JSON.stringify(path.join(root, 'src/components/BuildNext.jsx'))};\nimport Page from ${JSON.stringify(path.join(root, 'src/pages/ResultsPage.jsx'))};\nexport default function P() { return [BuildNextPanel, Page]; }\n`);
  assert.equal(hasBuildNext(await graph(planted)), true);
});
