import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'c141-796-')), 'bundle.cjs');
await build({
  stdin: {
    contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server';
export { default as WaitingForAccess } from './src/components/WaitingForAccess.jsx';`,
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const b = createRequire(import.meta.url)(outfile);

test('REQ-796: the waiting panel puts Try again in the same row as Request Access, once', () => {
  const html = b.renderToStaticMarkup(b.createElement(b.WaitingForAccess, { tables: [{ table: 'c.s.t', owner: 'o' }], onRetry() {} }));
  assert.equal((html.match(/>Try again</g) || []).length, 1);
  const row = html.match(/<div class="flex flex-wrap gap-2">(.*?)<\/div>/s)?.[1] || '';
  assert.match(row, />Request Access<\/button>[^]*>Try again</);
});
