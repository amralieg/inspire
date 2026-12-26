import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'r488-')), 'm.cjs');
await build({
  stdin: { contents: "import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import * as mod from './src/components/RunMetrics.jsx'; import { METRIC_STYLE } from './src/lib/metricStyle.js'; export { React, renderToStaticMarkup, mod, METRIC_STYLE };", resolveDir: root, loader: 'jsx' },
  outfile, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', loader: { '.js': 'jsx' }, logLevel: 'error',
});
const { React, renderToStaticMarkup, mod, METRIC_STYLE } = createRequire(import.meta.url)(outfile);
const html = (value) => renderToStaticMarkup(React.createElement(mod.RunBoxes, { status: 'done', score: 7, value, valueKnown: true, uses: 2, mvps: 0, docs: 0 }));

test('REQ-488: a run card shows the value-red box with its total', () => {
  const out = html({ totals: [{ currency: 'USD', amount: 3e6 }], n: 2, n_calculated: 2, n_estimated: 0 });
  assert.match(out, /data-metric="value"/);
  for (const cls of METRIC_STYLE.value.box.split(' ')) assert.ok(out.includes(cls), `value box has ${cls}`);
  assert.match(out, /\$3M/);
});

test('REQ-488: a run card with no total still shows the value-red box, saying Not calculated', () => {
  const out = html({ totals: [], n: 2, n_calculated: 0, n_estimated: 0 });
  assert.match(out, /data-metric="value"/);
  for (const cls of METRIC_STYLE.value.box.split(' ')) assert.ok(out.includes(cls), `value box has ${cls}`);
  assert.match(out, /Not calculated|not calculated/);
});
