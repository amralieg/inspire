import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const need = createRequire(import.meta.url);

async function load(file) {
  const out = await build({ entryPoints: [new URL(`../src/${file}`, import.meta.url).pathname], bundle: true, write: false, format: 'esm',
    platform: 'node', jsx: 'automatic', loader: { '.jsx': 'jsx', '.png': 'dataurl', '.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/*'] });
  const code = out.outputFiles[0].text.replace(/from "(react[^"]*)"/g, (_m, id) => `from "${pathToFileURL(need.resolve(id)).href}"`);
  return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
}
const { default: AppHeader } = await load('AppHeader.jsx');
const css = readFileSync(new URL('../src/styles/shell.css', import.meta.url), 'utf8');

const page = { id: 'p1', title: 'Passenger profiles that may belong to the same person' };
const props = (genieFull) => ({
  app: { title: 'Databricks Inspire Use Case Hub', user: { name: 'Ann', email: 'a@x.com' }, siblings: [] }, logo: 'data:,x', shown: [page], page, hub: null, summaries: {},
  admin: false, genieFull, go() {}, onOpen() {}, onScreen() {}, onGenie() {}, chrome: { palette: 'a', built: 'a', theme: 'light', onPalette() {}, onTheme() {} },
  sections: [], section: 'work', onSection() {}, counts: {}, onTour() {}, canTour: false,
});
const render = (genieFull) => renderToStaticMarkup(createElement(AppHeader, props(genieFull)));

for (const open of [false, true]) {
  test(`header with Ask ${open ? 'open' : 'closed'}: brand, centred use case title, Ask Genie switch, in that order`, () => {
    const html = render(open);
    const slot = (name) => html.indexOf(`class="${name}"`);
    assert.ok(slot('top-l') >= 0 && slot('top-l') < slot('top-c') && slot('top-c') < slot('top-r'), 'three slots in order');
    const brand = html.indexOf('Databricks Inspire Use Case Hub', slot('top-l'));
    const title = html.indexOf(page.title, slot('top-c'));
    const ask = html.indexOf('data-mode="genie"', slot('top-r'));
    assert.ok(brand > slot('top-l') && brand < slot('top-c'), 'brand in the left slot');
    assert.ok(title > slot('top-c') && title < slot('top-r'), 'title in the centre slot');
    assert.ok(ask > slot('top-r'), 'Ask Genie in the right slot');
    assert.match(html, new RegExp(`data-mode="genie"[^>]*aria-pressed="${open}"`));
    assert.match(html, /<header class="top"/);
  });
}

test('the centre slot is centred between two equal-weight side slots on one non-wrapping line', () => {
  assert.match(css, /\.top\{[^}]*flex-wrap:nowrap/);
  assert.match(css, /\.top>\.top-l,\.top>\.top-r\{flex:1 1 0/);
  assert.match(css, /\.top>\.top-c\{[^}]*justify-content:center/);
});
