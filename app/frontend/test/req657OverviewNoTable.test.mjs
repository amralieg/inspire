import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'ov657-')), 'ov.cjs');
await build({
  stdin: { contents: "import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import Overview from './src/components/results/ResultsOverview.jsx'; export { React, renderToStaticMarkup, Overview };", resolveDir: root, loader: 'jsx' },
  outfile, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', loader: { '.js': 'jsx' }, logLevel: 'error',
});
const { React, renderToStaticMarkup, Overview } = createRequire(import.meta.url)(outfile);

test('REQ-657: the Overview page has no use-case table and no Excel button; the summary content still shows', () => {
  const documents = { allUseCases: [{ No: 'A-1', Name: 'One' }], valueOf: () => 0, valueText: () => '', onExcel: () => {} };
  const html = renderToStaticMarkup(React.createElement(Overview, { panel: 'overview', onPanel: () => {}, ...documents, outcomeBar: React.createElement('p', { id: 'bar' }, 'summary-bar') }, React.createElement('p', null, 'graph-child')));
  assert.doesNotMatch(html, /data-overview-table/);
  assert.doesNotMatch(html, /data-overview-excel/);
  assert.match(html, /summary-bar/);
  assert.match(html, /graph-child/);
});
