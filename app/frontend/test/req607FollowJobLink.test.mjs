import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// REQ-607: a build's progress card shows "Follow the job in Databricks", linking to the run that created it, so its logs can be traced.
const root = new URL('../', import.meta.url).pathname;
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'req607-')), 'm.cjs');
await build({
  stdin: {
    contents: "import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import Card from './src/components/MvpProgress.jsx'; export { React, renderToStaticMarkup, Card };",
    resolveDir: root, loader: 'jsx',
  },
  outfile, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', loader: { '.js': 'jsx' }, logLevel: 'error',
});
const { React, renderToStaticMarkup, Card } = createRequire(import.meta.url)(outfile);
const render = (runUrl) => renderToStaticMarkup(React.createElement(Card, {
  stages: [], summary: { active: false }, chip: null, reason: '', toneClass: () => '', version: '', view: { open: false, show() {}, close() {} }, runUrl,
}));

test('REQ-607 must-fail: no run url, no link', () => {
  assert.doesNotMatch(render(''), /data-build-job-link/);
});

test('REQ-607 must-keep: a run url renders the link, new tab, same href', () => {
  const html = render('https://workspace.example.com/#job/1/run/42');
  assert.match(html, /<a data-build-job-link=""[^>]*href="https:\/\/workspace\.example\.com\/#job\/1\/run\/42"[^>]*target="_blank"/);
  assert.match(html, /Follow the job in Databricks/);
});
