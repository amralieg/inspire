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

const headerOut = path.join(mkdtempSync(path.join(os.tmpdir(), 'r488h-')), 'h.cjs');
await build({
  stdin: { contents: "import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import RunHeader from './src/components/results/RunHeader.jsx'; import { METRIC_STYLE } from './src/lib/metricStyle.js'; import { RUN_VALUE_LABEL } from './src/components/ValueTotalsPanel.jsx'; export { React, renderToStaticMarkup, RunHeader, METRIC_STYLE, RUN_VALUE_LABEL };", resolveDir: root, loader: 'jsx' },
  outfile: headerOut, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', loader: { '.js': 'jsx' }, logLevel: 'error',
});
const H = createRequire(import.meta.url)(headerOut);
const header = (value) => H.renderToStaticMarkup(H.React.createElement(H.RunHeader, { tabs: null, title: 'Run 1', business: 'Acme', dateText: '', badge: null, onChangeRun() {}, stats: [], value, counts: { mvps: null }, live: false }));
const headerBox = (out) => out.slice(out.indexOf('data-run-header-value'));

test('REQ-488: the run header shows the value-red box with the run total and its label', () => {
  const out = headerBox(header({ totals: [{ currency: 'USD', amount: 3e6 }], n: 2, n_calculated: 2, n_estimated: 0 }));
  assert.match(out, /data-run-value-box=""[^>]*data-metric="value"/);
  for (const cls of H.METRIC_STYLE.runValue.box.split(' ')) assert.ok(out.includes(cls), `header value box has ${cls}`);
  assert.ok(out.includes(H.RUN_VALUE_LABEL));
  assert.match(out, /\$3M/);
});

test('REQ-488: the run header with no total still shows the value-red box, saying Not calculated', () => {
  const out = headerBox(header({ totals: [], n: 2, n_calculated: 0, n_estimated: 0 }));
  assert.match(out, /data-run-value-box=""[^>]*data-metric="value"/);
  for (const cls of H.METRIC_STYLE.runValue.box.split(' ')) assert.ok(out.includes(cls), `header value box has ${cls}`);
  assert.match(out, /Not calculated/);
});

test('REQ-488: the run header shows the box even before any value is read (null value)', () => {
  const out = headerBox(header(null));
  assert.match(out, /data-run-value-box=""[^>]*data-metric="value"/);
  assert.match(out, /Not calculated/);
});

test('REQ-488: ResultsPage renders RunHeader and hands it the run value', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(path.join(root, 'src/pages/ResultsPage.jsx'), 'utf8');
  assert.match(src, /<RunHeader\b[\s\S]*?value=\{valueTotals\?\.run \? \(valueTotals\.run_value \|\| valueTotals\.run\) : null\}/);
});
