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
    platform: 'node', jsx: 'automatic', loader: { '.jsx': 'jsx' }, external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/*'] });
  const code = out.outputFiles[0].text.replace(/from "(react[^"]*)"/g, (_m, id) => `from "${pathToFileURL(need.resolve(id)).href}"`);
  return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
}
const { default: WaitingForAccess } = await load('WaitingForAccess.jsx');

const waiting = { owners: ['Dana Owner'], access: { ok: false, statements: [] } };
const page = (Component) => renderToStaticMarkup(createElement(Component, { waiting, onCheck() {} }));

const isWaitingPage = (html) => /This App is waiting for access to its data/.test(html) && /Dana Owner/.test(html) && /The App cannot read the tables/.test(html) && /<button[^>]*>Check again<\/button>/.test(html);
const buildBesideRefusal = (html) => /<button[^>]*>\s*(Build|Start build)\b/i.test(html);

test('REQ-042: the refusal offers Check again and no Build button beside it', () => {
  const planted = () => createElement('div', null, createElement(WaitingForAccess, { waiting, onCheck() {} }), createElement('button', { type: 'button' }, 'Build'));
  assert.ok(buildBesideRefusal(page(planted)), 'a Build button beside the refusal is caught');
  assert.ok(!buildBesideRefusal(page(WaitingForAccess)));
  assert.match(page(WaitingForAccess), /Check again/);
});
