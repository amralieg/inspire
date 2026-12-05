// REQ-488, REQ-631: every run's total sits in a value-red box (the metricStyle value fill), not a neutral card. Static markup, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'c43val2-'));
const outfile = path.join(dir, 'b.cjs');
await build({
  stdin: {
    contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server';
      export { RunValueLine } from './src/components/ValueTotalsPanel.jsx';
      export { METRIC_STYLE } from './src/lib/metricStyle.js';`,
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const b = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });
const html = (props) => b.renderToStaticMarkup(b.createElement(b.RunValueLine, props));

test('REQ-488: the run total box wears the value-red classes and no neutral surface', () => {
  const out = html({ value: { totals: [{ currency: 'USD', amount: 3e6 }], n: 2, n_calculated: 2, n_estimated: 0 } });
  const box = /<div[^>]*data-run-value-box[^>]*>/.exec(out)?.[0] || '';
  for (const cls of b.METRIC_STYLE.value.box.split(' ')) assert.ok(box.includes(cls), `box has ${cls}`);
  assert.doesNotMatch(box, /bg-surface/);
});

test('REQ-488 must-keep: no total means no box', () => {
  assert.doesNotMatch(html({ value: { totals: [], n: 2, n_calculated: 0, n_estimated: 0 } }), /data-run-value-box/);
});
