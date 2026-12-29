import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { METRIC_STYLE, METRIC_HEX } from '../src/lib/metricStyle.js';

const root = new URL('../', import.meta.url).pathname;
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'r488c-')), 'm.cjs');
await build({
  stdin: { contents: "import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import * as mod from './src/components/RunMetrics.jsx'; export { React, renderToStaticMarkup, mod };", resolveDir: root, loader: 'jsx' },
  outfile, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', loader: { '.js': 'jsx' }, logLevel: 'error',
});
const { React, renderToStaticMarkup, mod } = createRequire(import.meta.url)(outfile);
const NOT_RED = /\b(?:bg|border|text|ring)-(?:db-(?:blue|green|navy|teal|yellow|orange)|blue|green|emerald|sky|indigo|amber|yellow|orange|teal|score|saved)[\w/-]*/;
const hue = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return r > 150 && r > g * 2 && r > b * 2; };

test('REQ-488: the value box and the run value box are db-red, and no class names another colour', () => {
  for (const key of ['value', 'runValue']) {
    const box = METRIC_STYLE[key].box;
    assert.match(box, /\bbg-db-red-50!/, key);
    assert.match(box, /\bborder-db-red\/30\b/, key);
    assert.doesNotMatch(box, NOT_RED, key);
  }
  assert.ok(hue(METRIC_HEX.value), `value hex ${METRIC_HEX.value} is red`);
});

test('REQ-488: the rendered run card value box carries db-red and no other colour, with and without a total', () => {
  for (const value of [{ totals: [{ currency: 'USD', amount: 3e6 }], n: 2, n_calculated: 2, n_estimated: 0 }, { totals: [], n: 2, n_calculated: 0, n_estimated: 0 }]) {
    const out = renderToStaticMarkup(React.createElement(mod.RunBoxes, { status: 'done', score: 7, value, valueKnown: true, uses: 2, mvps: 0, docs: 0 }));
    const box = out.slice(out.lastIndexOf('<', out.indexOf('data-metric="value"')), out.indexOf('data-metric="value"') + 400);
    assert.match(box, /db-red-50/);
    assert.doesNotMatch(box.split('data-metric="value"')[0], NOT_RED);
  }
});

test('REQ-488 must-fail: a box swapped to the score blue is caught by the red assertion', () => {
  const swapped = METRIC_STYLE.score.box;
  assert.doesNotMatch(swapped, /\bbg-db-red-50!/);
  assert.ok(!hue(METRIC_HEX.score));
});
