// REQ-661 (Amr: "generate doc is not a button, why"): the docs action on each use case card is a real button styled like Build MVP.
import test from 'node:test';
import assert from 'node:assert/strict';
import { bundle } from './req659to668Support.mjs';

const m = await bundle("import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import Row from './src/components/results/UseCaseRow.jsx'; export { React, renderToStaticMarkup, Row };");
const uc = { No: 'N01-U01', Name: 'Churn watch', 'Business Domain': 'Sales', Subdomain: 'Retention' };
const html = (props = {}) => m.renderToStaticMarkup(m.React.createElement(m.Row, { uc, index: 1, onGenerateDocs: () => {}, onImplement: () => {}, ...props }));
const buttons = (h) => [...h.matchAll(/<button\b([^>]*)>(.*?)<\/button>/gs)].map((x) => ({ attrs: x[1], text: x[2].replace(/<[^>]+>/g, '').trim(), cls: (x[1].match(/class="([^"]*)"/) || [])[1] || '' }));

test('REQ-661: Strategy Docs is a <button> with the same border/size classes as the Build MVP button', () => {
  const b = buttons(html());
  const build = b.find((x) => x.text === 'Build MVP'); const docs = b.find((x) => x.text === 'Strategy Docs');
  assert.ok(build && docs, `both buttons render: ${JSON.stringify(b.map((x) => x.text))}`);
  assert.match(docs.attrs, /type="button"/);
  assert.doesNotMatch(docs.attrs, /\sdisabled=/);
  assert.match(docs.cls, /\bborder\b/);
  assert.doesNotMatch(docs.cls, /underline/);
  const shared = (c) => c.split(/\s+/).filter((t) => /^(h-|px-|py-|rounded|border|text-\[|text-(xs|sm|caption)|inline-flex|justify-center|items-center|font-)/.test(t)).sort().join(' ');
  assert.equal(shared(docs.cls), shared(build.cls), 'same sizing and border classes as Build MVP (index 1 = outlined)');
});

test('REQ-661 must-keep: once docs exist the same button offers to update them; without a handler it is disabled, not a link', () => {
  assert.ok(buttons(html({ docsMade: true })).some((x) => x.text === 'Update Strategy Docs'));
  const off = buttons(html({ onGenerateDocs: undefined })).find((x) => x.text === 'Strategy Docs');
  assert.match(off.attrs, /\sdisabled=/);
});
