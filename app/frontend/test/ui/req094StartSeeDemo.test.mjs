import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'r094-')), 'b.cjs');
await build({
  stdin: {
    contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server';
      export { default as StartStep } from './src/components/startWizard/StartStep.jsx';`,
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const b = createRequire(import.meta.url)(outfile);
const html = (props) => b.renderToStaticMarkup(b.createElement(b.StartStep, props));

test('REQ-094: the no-data Start shows See Demo beside the no-data link', () => {
  const out = html({ onNoData() {}, onDemo() {} });
  assert.match(out, /data-wiz-no-data/);
  assert.match(out, /data-wiz-demo[^>]*>See Demo</);
  assert.ok(out.indexOf('data-wiz-no-data') < out.indexOf('data-wiz-demo'));
});

test('REQ-094: no demo available shows no See Demo', () => {
  assert.doesNotMatch(html({ onNoData() {} }), /See Demo/);
});
