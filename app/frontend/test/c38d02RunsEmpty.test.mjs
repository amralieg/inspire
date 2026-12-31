import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// RC7W-W1b-12 (T-587-UI-09): the Runs page with no runs says so and offers Start New Discovery; the subtitle is grammatical.
const root = new URL('../', import.meta.url).pathname;
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'runs-empty-')), 'runs.cjs');
await build({
  stdin: {
    contents: "import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import * as mod from './src/pages/RunsPage.jsx'; export { React, renderToStaticMarkup, mod };",
    resolveDir: root, loader: 'jsx',
  },
  outfile, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', loader: { '.js': 'jsx' }, logLevel: 'error',
});
const { React, renderToStaticMarkup, mod } = createRequire(import.meta.url)(outfile);

test('RC7W-W1b-12: with no runs the Runs page shows "No runs yet" and a Start New Discovery action', () => {
  assert.equal(typeof mod.RunsEmpty, 'function');
  const html = renderToStaticMarkup(React.createElement(mod.RunsEmpty, { onStart: () => {} }));
  assert.match(html, /No runs yet/);
  assert.match(html, /<button[^>]*>Start New Discovery<\/button>/);
});

test('the subtitle says up to 2 runs run at a time and the rest wait (REQ-587b; was: runs start one after another)', () => {
  const html = renderToStaticMarkup(React.createElement(mod.default, { settings: {} }));
  assert.match(html, /Up to 2 runs run at a time; the rest wait in order. Open any run to read it, then choose to run it or not./);
});

test('unticking Show archived hides archived rows at once, before the list read without them answers (REQ-668 RUN-1)', () => {
  const archived = { id: 'archived', states: ['archived'] }, done = { id: 'done', states: ['done'] };
  const rows = [{ plan_id: 'a', status: 'archived' }, { plan_id: 'b', status: 'done', label: 'Archived' }, { plan_id: 'c', status: 'done' }];
  assert.deepEqual(rows.filter(mod.inSection(archived, false)).map((r) => r.plan_id), []);
  assert.deepEqual(rows.filter(mod.inSection(archived, true)).map((r) => r.plan_id), ['a', 'b']);
  assert.deepEqual(rows.filter(mod.inSection(done, false)).map((r) => r.plan_id), ['c']);
});
