import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'w653-')), 'w.cjs');
await build({
  stdin: { contents: "import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import Macro from './src/components/value/MacroChart.jsx'; import { ValueSideBox } from './src/components/CalculateValueDialog.jsx'; export { React, renderToStaticMarkup, Macro, ValueSideBox };", resolveDir: root, loader: 'jsx' },
  outfile, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', loader: { '.js': 'jsx' }, logLevel: 'error',
});
const { React, renderToStaticMarkup, Macro, ValueSideBox } = createRequire(import.meta.url)(outfile);
globalThis.window = { matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }), addEventListener() {}, removeEventListener() {}, innerWidth: 1440 };
const small = /class="[^"]*\btext-(xs|caption)\b/;

test('REQ-653: the macro chart axis labels are at least 14px', () => {
  const series = { points: [{ period: '2020', value: 1 }, { period: '2021', value: 2 }, { period: '2022', value: 3, forecast: true }] };
  const html = renderToStaticMarkup(React.createElement(Macro, { series }));
  assert.match(html, /data-macro-axis/);
  assert.doesNotMatch(html, small);
});

test('REQ-653: the value box beside the wizard pages is at least 14px', () => {
  const aside = [renderToStaticMarkup(React.createElement(ValueSideBox, { liveTotal: '$1', money: true, step: 0, total: 3 }))];
  assert.match(aside[0], /data-value-side-box/);
  assert.doesNotMatch(aside[0], small);
});
