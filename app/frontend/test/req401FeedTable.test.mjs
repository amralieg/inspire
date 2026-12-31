import test from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ReactMarkdown from 'react-markdown';
import { FEED_MARKDOWN, FEED_REMARK } from '../src/lib/feedMarkdown.js';

const TABLE = 'Result:\n\n| Name | Count |\n| --- | --- |\n| a | 1 |\n';
const render = (text, props) => renderToStaticMarkup(createElement(ReactMarkdown, { unwrapDisallowed: true, ...props }, text));

test('REQ-401 a table in the feed explanation renders as a table, never raw pipes', () => {
  const html = render(TABLE, { remarkPlugins: FEED_REMARK, allowedElements: FEED_MARKDOWN });
  assert.match(html, /<table>/);
  assert.match(html, /<th>Name<\/th>/);
  assert.ok(!html.includes('| ---'), html);
});

test('REQ-401 the old list without tables showed raw pipes (must-fail case)', () => {
  const html = render(TABLE, { allowedElements: ['p', 'strong', 'em', 'code', 'ul', 'ol', 'li'] });
  assert.ok(html.includes('| ---'), html);
});

test('REQ-401 a multi-row table with aligned columns and trailing text renders every row and keeps the text', () => {
  const text = '| Day | Score |\n|:--|--:|\n| May 11 | 4.79 |\n| May 12 | 1.02 |\n\nTier: Monitor.';
  const html = render(text, { remarkPlugins: FEED_REMARK, allowedElements: FEED_MARKDOWN });
  assert.equal((html.match(/<tr>/g) || []).length, 3);
  assert.match(html, /<td[^>]*>May 12<\/td>/);
  assert.match(html, /Tier: Monitor\./);
  assert.ok(!html.includes('|'), html);
});
