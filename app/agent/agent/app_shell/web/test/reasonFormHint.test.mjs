import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const need = createRequire(import.meta.url);

async function load(file) {
  const out = await build({ entryPoints: [new URL(`../src/${file}`, import.meta.url).pathname], bundle: true, write: false, format: 'esm',
    platform: 'node', jsx: 'automatic', loader: { '.jsx': 'jsx', '.css': 'empty' }, external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/*'] });
  const code = out.outputFiles[0].text.replace(/from "(react[^"]*)"/g, (_m, id) => `from "${pathToFileURL(need.resolve(id)).href}"`);
  return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
}
const { ReasonForm } = await load('PlanVersions.jsx');
const html = (props) => renderToStaticMarkup(createElement(ReasonForm, { ask: 'Why?', onSubmit() {}, ...props }));

test('REQ-054: a disabled reason Save says a reason is missing', () => {
  assert.match(html({}), /data-reason-save[^>]*>|title="Add a reason to save\."[^>]*data-reason-save/);
  assert.match(html({}), /title="Add a reason to save\."/);
});

test('REQ-054: an optional reason form keeps its Save enabled with no hint', () => {
  assert.doesNotMatch(html({ required: false }), /title="Add a reason/);
});
