import test from 'node:test';
import assert from 'node:assert/strict';
import { bundleOf } from './mutatedBundle.mjs';

const SRC = "import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import { UseCaseNameTitle } from './src/components/UseCaseNameEditor.jsx'; export { React, renderToStaticMarkup, UseCaseNameTitle };";
const rename = { editing: false, canRename: true, start() {}, value: 'Predict churn' };
const html = ({ React, renderToStaticMarkup, UseCaseNameTitle }) => renderToStaticMarkup(React.createElement(UseCaseNameTitle, { text: 'Predict churn', rename }));
const pencilFollowsName = (out) => /<span class="min-w-0"><h3 [^>]*class="[^"]*\binline\b[^"]*">Predict churn<\/h3><button[^>]*aria-label="Rename Predict churn"/.test(out);

test('REQ-453-status: the rename pencil is rendered right after the name, inline (must-keep)', async () => {
  assert.ok(pencilFollowsName(html(await bundleOf(SRC))));
});

test('REQ-453-status: a copy of the real component that makes the name a block is caught (must-fail planted)', async () => {
  const planted = await bundleOf(SRC, { filter: /UseCaseNameEditor\.jsx$/, from: '${NAME_TEXT_CLASS} inline ', to: '${NAME_TEXT_CLASS} block w-full ' });
  assert.equal(pencilFollowsName(html(planted)), false);
});
