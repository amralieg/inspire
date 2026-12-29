import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'r593d-')), 'bundle.cjs');
await build({
  stdin: {
    contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server';
export { default as WaitingForAccess } from './src/components/WaitingForAccess.jsx';`,
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const b = createRequire(import.meta.url)(outfile);

test('REQ-593d: a build waiting for access shows its status, names each table with its owner and offers Request Access', () => {
  const html = b.renderToStaticMarkup(b.createElement(b.WaitingForAccess, {
    tables: [{ table: 'main.s.returns', owner: 'owner@example.com' }, { table: 'main.s.refunds', owner: '' }], onRetry() {} }));
  assert.match(html, /role="status"/);
  assert.match(html, /Access needed\. go\/inspire cannot read these tables yet, so nothing was built\./);
  assert.match(html, /main\.s\.returns: owned by owner@example\.com/);
  assert.match(html, /main\.s\.refunds: owned by unknown/);
  assert.match(html, />Request Access</);
});
