import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'start-narrow-'));
const outfile = path.join(dir, 'choose.cjs');
await build({
  stdin: {
    contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as ChoosePage } from './src/pages/ChoosePage.jsx';",
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, jsx: 'automatic', format: 'cjs', platform: 'node', outfile, logLevel: 'error',
  loader: { '.js': 'jsx', '.svg': 'dataurl', '.png': 'dataurl' },
  external: ['exceljs', 'jspdf', 'pptxgenjs', 'jspdf-autotable', 'pdfjs-dist'],
});
const { createElement, renderToStaticMarkup, ChoosePage } = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });

test('REQ-303: the rendered Start page content column is at most 768 px wide', () => {
  const html = renderToStaticMarkup(createElement(ChoosePage, { settings: {}, update() {} }));
  const column = html.match(/<div[^>]*data-runs-loading[^>]*class="([^"]*)"/) || html.match(/<div[^>]*class="([^"]*)"[^>]*data-runs-loading/);
  assert.ok(column, 'the Start page renders its content column');
  const cap = column[1].match(/max-w-(\S+)/)[1];
  const px = { '3xl': 768, '2xl': 672, xl: 576 }[cap] ?? Number((cap.match(/\[(\d+)px\]/) || [])[1]);
  assert.ok(px && px <= 768, `the Start column is ${cap}`);
});
