import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';

// REQ-559 (T-DOC-10): a saved document can be viewed in place, downloaded, or found in Assets, from the Generate docs result.
// The panel is drawn with a finished run (the app-level run stubbed); docView reads PPTX / DOCX / PDF in the browser.
const root = new URL('../', import.meta.url).pathname;
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'req559-')), 'm.cjs');
const runStub = {
  name: 'run-stub',
  setup(b) {
    b.onResolve({ filter: /docsRun\.jsx$/ }, () => ({ path: 'docsRun', namespace: 'stub' }));
    b.onResolve({ filter: /\/ModalDialog$/ }, () => ({ path: 'modal', namespace: 'stub' }));
    b.onLoad({ filter: /^modal$/, namespace: 'stub' }, () => ({ loader: 'js', resolveDir: root, contents:
      `import { createElement as h } from 'react'; export default ({ children, footer }) => h('div', null, children, footer);` }));
    b.onLoad({ filter: /^docsRun$/, namespace: 'stub' }, () => ({ loader: 'js', resolveDir: root, contents:
      `export const docsCounts = (run) => ({ done: Object.values(run.files).filter((f) => f.state === 'done').length, failed: 0, stopped: 0, total: run.plan.length });
       export const useDocsRun = () => ({ run: globalThis.__run, stop() {}, hide() {}, dismiss() {}, show() {} });` }));
  },
};
await build({
  stdin: { contents: "import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import Panel from './src/components/GenerateDocsPanel.jsx'; import * as view from './src/lib/docView.js'; export { React, renderToStaticMarkup, Panel, view };", resolveDir: root, loader: 'jsx' },
  outfile, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', loader: { '.js': 'jsx' }, plugins: [runStub], logLevel: 'error',
});
const { React, renderToStaticMarkup, Panel, view } = createRequire(import.meta.url)(outfile);

const run = (files) => ({ sessionId: 's1', folder: '/Users/a/inspire', names: ['All'], pages: ['documents'], running: false, stopping: false, open: true,
  plan: files.map(([name]) => ({ name })), files: Object.fromEntries(files.map(([name, state]) => [name, { state }])) });

test('REQ-559: each saved file offers View (pdf, pptx, xlsx, docx), Download and Go to document; a failed file offers none', () => {
  globalThis.__run = run([['a.pdf', 'done'], ['a.pptx', 'done'], ['a.xlsx', 'done'], ['a.docx', 'done'], ['a.png', 'done'], ['b.pdf', 'failed']]);
  const html = renderToStaticMarkup(React.createElement(Panel, {}));
  for (const n of ['a.pdf', 'a.pptx', 'a.xlsx', 'a.docx']) for (const verb of ['View', 'Download', 'Go to document']) assert.match(html, new RegExp(`aria-label="${verb} ${n}"`), `${verb} ${n}`);
  assert.match(html, /aria-label="Download a\.png"/);
  assert.doesNotMatch(html, /aria-label="View a\.png"/, 'a picture is not viewable here');
  assert.doesNotMatch(html, /aria-label="(View|Download|Go to document) b\.pdf"/);
});

test('REQ-559: viewOf opens a PDF as a blob URL, a deck as its slides, a Word file as its paragraphs, and anything else says to download', async () => {
  URL.createObjectURL = () => 'blob:x';
  const pdf = await view.viewOf('a.pdf', new Blob(['%PDF-1.4']));
  assert.deepEqual(pdf, { type: 'pdf', url: 'blob:x' });

  const deck = new JSZip();
  deck.file('ppt/slides/slide2.xml', '<p><a:t>Second</a:t><a:t>line &amp; two</a:t></p>');
  deck.file('ppt/slides/slide1.xml', '<p><a:t>Cover</a:t><a:t>Sub</a:t></p>');
  const slides = await view.viewOf('a.pptx', new Blob([await deck.generateAsync({ type: 'uint8array' })]));
  assert.equal(slides.type, 'slides');
  assert.deepEqual(slides.slides.map((s) => [s.title, s.lines]), [['Cover', ['Sub']], ['Second', ['line & two']]]);

  const doc = new JSZip();
  doc.file('word/document.xml', '<w:p><w:t>One</w:t></w:p><w:p><w:t>Two &lt;b&gt;</w:t></w:p>');
  const text = await view.viewOf('a.docx', new Blob([await doc.generateAsync({ type: 'uint8array' })]));
  assert.deepEqual(text, { type: 'text', paragraphs: ['One', 'Two <b>'] });

  assert.match((await view.viewOf('a.zip', new Blob(['x']))).message, /Download it instead/);
  assert.equal((await view.viewOf('a.docx', new Blob(['not a zip']))).type, 'error');
});
