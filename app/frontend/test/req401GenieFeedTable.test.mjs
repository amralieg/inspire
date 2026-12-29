import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'req401-')), 'feed.cjs');
await build({
  stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as GenieFeed } from './src/components/GenieFeed.jsx';",
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const { createElement, renderToStaticMarkup, GenieFeed } = createRequire(import.meta.url)(outfile);

const TABLE = 'Here is the result:\n\n| Name | Count |\n| --- | --- |\n| a | 1 |\n| b | 2 |\n\nDone.';
const feed = [{ kind: 'message', at: '2020-01-01T00:00:00Z', text: TABLE }];

test('REQ-401: the real Genie feed component renders a table in an explanation as a table, never raw pipes', () => {
  const html = renderToStaticMarkup(createElement(GenieFeed, { feed, arrivals: new Map(), active: false, working: '', scroller: { current: null } }));
  assert.match(html, /<table/);
  assert.match(html, /<th[^>]*>Name<\/th>/);
  assert.equal((html.match(/<tr>/g) || []).length, 3);
  assert.match(html, /<td[^>]*>b<\/td>/);
  assert.ok(!html.includes('| ---'), html);
  assert.ok(!html.includes('|'), html);
  assert.match(html, /Done\./);
});
