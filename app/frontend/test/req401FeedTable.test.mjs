import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown from 'react-markdown';
import { FEED_COMPONENTS, FEED_MARKDOWN, FEED_PLUGINS } from '../src/lib/feedMarkdown.js';

const TABLE = 'Result:\n\n| Name | Count |\n| --- | --- |\n| a | 1 |\n| b | 2 |\n';
const render = (text) => renderToStaticMarkup(createElement(ReactMarkdown, { remarkPlugins: FEED_PLUGINS, allowedElements: FEED_MARKDOWN, unwrapDisallowed: true, components: FEED_COMPONENTS }, text));

test('REQ-401: a markdown table in the feed renders as a table, never raw pipes', () => {
  const html = render(TABLE);
  assert.match(html, /<table/);
  assert.equal((html.match(/<td/g) || []).length, 4);
  assert.doesNotMatch(html, /\|/);
  assert.doesNotMatch(html, /---/);
});

test('REQ-401: plain text and lists still render as before', () => {
  assert.match(render('- one\n- two'), /<ul[^>]*>\s*<li>one<\/li>\s*<li>two<\/li>\s*<\/ul>/);
});

test('REQ-401: the feed uses the shared markdown settings', () => {
  const src = readFileSync(new URL('../src/components/GenieFeed.jsx', import.meta.url), 'utf8');
  assert.match(src, /remarkPlugins=\{FEED_PLUGINS\}/);
});
