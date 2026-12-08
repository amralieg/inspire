import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// REQ-AUD-12 / REQ-594k (C47-CUJ-B-GAPS-G11): the Start page run box and the Results header show the same Discovery effort saved for one run (documents count on both).
const root = new URL('../', import.meta.url).pathname;
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'runboxes-docs-')), 'm.cjs');
await build({
  stdin: {
    contents: "import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import * as mod from './src/components/RunMetrics.jsx'; import { consultantSaved } from './src/lib/consultantSaved.js'; export { React, renderToStaticMarkup, mod, consultantSaved };",
    resolveDir: root, loader: 'jsx',
  },
  outfile, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', loader: { '.js': 'jsx' }, logLevel: 'error',
});
const { React, renderToStaticMarkup, mod, consultantSaved } = createRequire(import.meta.url)(outfile);

test('REQ-AUD-12: 10 use cases, 0 MVPs, 10 documents read 220 hours on the Start run box, as on the Results header', () => {
  const header = consultantSaved({ use_cases: 10, mvps: 0, docs: 10 }).hours;
  assert.equal(header, 220);
  const html = renderToStaticMarkup(React.createElement(mod.RunBoxes, { status: 'done', score: 7, value: null, valueKnown: true, uses: 10, mvps: 0, docs: 10 }));
  assert.match(html, new RegExp(`${header} consultant hours`));
});

test('REQ-AUD-12: the all-runs band sums use cases, MVPs and documents of every run (10 uc + 10 docs, 5 uc + 0 docs = 220 + 30 hours)', () => {
  const runs = [{ uses: 10, mvps: 0, docs: 10, score: 7, value: null }, { uses: 5, mvps: 0, docs: 0, score: 6, value: null }];
  const hours = runs.reduce((a, r) => a + consultantSaved({ use_cases: r.uses, mvps: r.mvps, docs: r.docs }).hours, 0);
  assert.equal(hours, 250);
  const html = renderToStaticMarkup(React.createElement(mod.OverallBand, { runs, valueKnown: true, all: null }));
  assert.match(html, new RegExp(`${hours} h`));
});
