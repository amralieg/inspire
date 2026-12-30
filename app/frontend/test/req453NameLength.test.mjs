import test from 'node:test';
import assert from 'node:assert/strict';
import { NAME_MAX, tidy } from '../src/lib/useCaseRename.js';

test('REQ-453: a renamed use case name is one tidy line of at most the width the box allows', () => {
  assert.equal(NAME_MAX, 200);
  assert.equal(tidy('  a \n b  '), 'a b');
  assert.equal(tidy('x'.repeat(500)).length, 200);
  assert.equal(tidy(`${'x'.repeat(199)} yyyy`), 'x'.repeat(199));
});

import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const outDir = mkdtempSync(path.join(os.tmpdir(), 'req453-'));
await build({
  stdin: { contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server';
    export { UseCaseNameTitle } from './src/components/UseCaseNameEditor.jsx';`, resolveDir: root, loader: 'js' },
  bundle: true, platform: 'node', format: 'cjs', outfile: path.join(outDir, 'b.cjs'), logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty', '.js': 'jsx' },
});
const b = createRequire(import.meta.url)(path.join(outDir, 'b.cjs'));
const title = (rename) => b.renderToStaticMarkup(b.createElement(b.UseCaseNameTitle, { text: 'Churn watch', rename }));
const idle = { editing: false, canRename: true, value: '', busy: false, error: '', setField() {}, blur() {}, commit() {}, leave() {}, start() {} };

test('REQ-453: the pencil follows the name inline and the name keeps room for it, so the box is never over the text', () => {
  const html = title(idle);
  assert.match(html, /<h3[^>]*class="[^"]*\binline\b[^"]*\bpe-14\b[^"]*">Churn watch<\/h3><button[^>]*aria-label="Rename Churn watch"[^>]*class="[^"]*-ms-14/);
  assert.doesNotMatch(title({ ...idle, canRename: false }), /pe-14|<button/);
});

test('REQ-453: while editing, the name box sits in its own row beside Saving and never spans over the heading text', () => {
  const html = title({ ...idle, editing: true, busy: true, error: 'too long' });
  assert.match(html, /<span class="inline-flex items-center gap-2 min-w-0"><input[^>]*maxLength="200"[^>]*class="[^"]*min-w-0 flex-1[^"]*"[^>]*\/><span role="status" data-saving/);
  assert.doesNotMatch(html, /<h3/);
  assert.ok(html.indexOf('<input') < html.indexOf('role="alert"'), 'the error line is below the box, not over it');
});
