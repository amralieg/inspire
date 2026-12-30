import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'src/components/SaveButton.jsx'), 'utf8');

async function load(code, name) {
  const dir = fs.mkdtempSync(path.join(root, 'node_modules', `.tmp-${name}-`));
  try {
    const entry = path.join(dir, 'SaveButton.jsx');
    fs.writeFileSync(entry, code);
    const out = path.join(dir, 'out.mjs');
    await build({ entryPoints: [entry], outfile: out, bundle: true, format: 'esm', platform: 'node', jsx: 'automatic', packages: 'external', absWorkingDir: root, nodePaths: [path.join(root, 'node_modules')], logLevel: 'silent' });
    return (await import(pathToFileURL(out).href + `?${Date.now()}`)).default;
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const html = (Button, props) => renderToStaticMarkup(React.createElement(Button, props, 'Save the scenario'));
const says = (markup) => markup.includes('Pick a scenario name first');
const props = { disabled: true, why: 'Pick a scenario name first' };

test('REQ-054 planted: a Save that ignores `why` shows no reason and the check catches it', async () => {
  const broken = await load(source.replace("const reason = disabled && !busy && why ? why : '';", "const reason = '';"), 'planted');
  assert.equal(says(html(broken, props)), false);
});

test('REQ-054 real: a disabled Save says what is missing, an enabled or busy one says nothing', async () => {
  const Button = await load(source, 'real');
  const off = html(Button, props);
  assert.equal(says(off), true);
  assert.match(off, /disabled=""/);
  assert.match(off, /data-save-why/);
  assert.equal(says(html(Button, { ...props, disabled: false })), false);
  assert.equal(says(html(Button, { ...props, busy: true })), false);
});
