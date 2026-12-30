import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'req120-')), 'out.cjs');
await build({
  stdin: {
    contents: "import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import * as mod from './src/components/monitor/StageDurationsDialog.jsx'; export { React, renderToStaticMarkup, mod };",
    resolveDir: root, loader: 'jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, jsx: 'automatic', logLevel: 'silent',
});
const { React, renderToStaticMarkup, mod } = createRequire(import.meta.url)(outfile);

test('120 the Stage durations body names a stage far slower than the median', () => {
  const stages = [{ name: 'discover', ms: 10000 }, { name: 'generate', ms: 12000 }, { name: 'build', ms: 600000 }, { name: 'review', ms: 11000 }];
  const html = renderToStaticMarkup(React.createElement(mod.StageDurationsBody, { stages }));
  assert.match(html, /Far slower than the other stages/);
  const even = renderToStaticMarkup(React.createElement(mod.StageDurationsBody, { stages: stages.map((s) => ({ ...s, ms: 10000 })) }));
  assert.doesNotMatch(even, /Far slower than the other stages/);
});
