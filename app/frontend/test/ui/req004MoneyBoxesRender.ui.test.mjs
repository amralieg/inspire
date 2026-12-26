import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'req004-')), 'b.cjs');
await build({
  stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { MoneyRuleEditor } from './src/components/MoneyRuleEditor.jsx';", resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const b = createRequire(import.meta.url)(outfile);
const render = (props) => b.renderToStaticMarkup(b.createElement(b.MoneyRuleEditor, { onChange() {}, ...props }));
const inputsOf = (html) => [...html.matchAll(/<input\b[^>]*>/g)].map((m) => m[0]).filter((tag) => !/type="(radio|checkbox)"/.test(tag));

test('REQ-004: the Measure step text boxes draw an edge so a person can see where to type', () => {
  const html = render({ part: 'window', value: { statuses: ['closed'], status_column: 'state' } });
  const boxes = inputsOf(html);
  assert.ok(boxes.length >= 2, 'window and statuses boxes render');
  for (const tag of boxes) {
    assert.match(tag, /type="text"/, tag);
    assert.match(tag, /class="[^"]*\bborder\b[^"]*\bborder-border\b/, `${tag} has a drawn border`);
  }
});
