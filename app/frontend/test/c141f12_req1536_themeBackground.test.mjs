import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'c141-1536-')), 'bundle.cjs');
await build({
  stdin: {
    contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { ThemeProvider } from './src/ThemeContext.jsx';`,
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic',
});
const b = createRequire(import.meta.url)(outfile);

const classes = new Set();
globalThis.document = { documentElement: { classList: { toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)), add: (c) => classes.add(c), remove: (c) => classes.delete(c) } } };
globalThis.window = { matchMedia: () => ({ matches: false }) };
const store = { inspire_theme: 'dark' };
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };

test('REQ-1536: a saved dark choice puts the dark class on the page before any effect runs, so a reload never paints light first', () => {
  b.renderToStaticMarkup(b.createElement(b.ThemeProvider, null, null));
  assert.ok(classes.has('dark'));
});

test('REQ-1536: the page background follows the theme token, with no fixed colour on the body', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /<body[^>]*\bclass=/);
  const css = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  assert.match(css, /\nbody \{[^}]*background-color: var\(--t-bg\)/);
  assert.match(css, /\.dark \{[^}]*--t-bg: #232327/);
  assert.match(css, /:root \{[^}]*--t-bg: #F7F7F8/);
});
