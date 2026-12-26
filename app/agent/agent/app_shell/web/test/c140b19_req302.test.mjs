import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

const need = createRequire(import.meta.url);
const SRC = new URL('../src/', import.meta.url).pathname;

async function load(patch) {
  const plugins = patch ? [{ name: 'plant', setup(b) {
    b.onLoad({ filter: /records\.js$/ }, (a) => ({ contents: patch(readFileSync(a.path, 'utf8')), loader: 'js', resolveDir: SRC }));
  } }] : [];
  const out = await build({ entryPoints: [`${SRC}Records.jsx`], bundle: true, write: false, format: 'esm', platform: 'node', jsx: 'automatic',
    loader: { '.jsx': 'jsx', '.css': 'empty' }, plugins, external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/*'] });
  const code = out.outputFiles[0].text.replace(/from "(react[^"]*)"/g, (_m, id) => `from "${pathToFileURL(need.resolve(id)).href}"`);
  return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
}

const meta = { label: 'name', key: 'id' };
const app = { user: { email: 'a@example.com' }, pages: [{ id: 'p1', title: 'Review Risky Card Payments', question: 'Which cards to hold?', records: meta, genie: { enabled: false } }], options: {}, genie: { enabled: false } };
const row = { id: '71b5bbb38b', name: 'card 71b5bbb38b' };
const panel = (mod) => renderToStaticMarkup(createElement(mod.RecordPanel, { meta, app, pageId: 'p1', row, list: {}, onClose() {}, onChanged() {} }));

const titled = (html) => /<h2>Review risky card payment for card 71b5bbb38b<\/h2>/.test(html);
const goaled = (html) => /<p class="goal" data-goal="[^"]*">Your job is to answer: Which cards to hold\?, now look at this record: card 71b5bbb38b<\/p>/.test(html);

test('REQ-302 must-keep: the rendered record panel titles itself with the use case action and the record, then states the goal', async () => {
  const html = panel(await load());
  assert.ok(titled(html));
  assert.ok(goaled(html));
});

test('REQ-302 must-fail: a panel whose title is only the record name, or that has no goal line, is caught', async () => {
  assert.ok(!titled(panel(await load((s) => s.replace('export const recordHeading = (phrase, name) => (phrase && name ? `${phrase} for ${name}` : phrase || name);', 'export const recordHeading = (phrase, name) => name;')))));
  assert.ok(!goaled(panel(await load((s) => s.replace('return text ? `Your job', 'return false ? `Your job')))));
});
