import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from 'esbuild';

const here = path.dirname(new URL(import.meta.url).pathname);
const LOADERS = { '.jsx': 'jsx', '.css': 'empty', '.svg': 'empty', '.png': 'empty', '.woff2': 'empty' };

async function chunkInputs(entry) {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'req1334-'));
  try {
    const r = await build({ entryPoints: [entry], bundle: true, splitting: true, format: 'esm', outdir: out, write: false, metafile: true, logLevel: 'silent', loader: LOADERS, jsx: 'automatic', packages: 'external', define: { 'import.meta.env': '{}' } });
    const entryOut = Object.entries(r.metafile.outputs).find(([, o]) => o.entryPoint && path.resolve(o.entryPoint) === path.resolve(entry));
    return { entry: Object.keys(entryOut[1].inputs), all: Object.values(r.metafile.outputs).map((o) => Object.keys(o.inputs)) };
  } finally { fs.rmSync(out, { recursive: true, force: true }); }
}

const HEAVY = ['components/GenerateDocsDialog', 'components/GenerateDocsPanel'];
const has = (inputs, name) => inputs.some((i) => i.includes(name));

test('REQ-1334 the Review page entry chunk leaves the docs dialog and panel to lazy chunks', async () => {
  const { entry, all } = await chunkInputs(path.join(here, '../src/pages/ResultsPage.jsx'));
  for (const h of HEAVY) {
    assert.equal(has(entry, h), false, `${h} is in the Review page entry chunk`);
    assert.ok(all.some((inputs) => has(inputs, h)), `${h} is built into a lazy chunk`);
  }
});

test('REQ-1334 must-fail plant: a page that imports the dialog statically puts it in the entry chunk', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'req1334p-'));
  try {
    const plant = path.join(dir, 'Plant.jsx');
    fs.writeFileSync(plant, `import D from ${JSON.stringify(path.join(here, '../src/components/GenerateDocsDialog.jsx'))};\nexport default D;\n`);
    const { entry } = await chunkInputs(plant);
    assert.equal(has(entry, 'components/GenerateDocsDialog'), true);
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
