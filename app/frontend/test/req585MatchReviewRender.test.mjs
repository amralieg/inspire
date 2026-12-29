import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const require = createRequire(import.meta.url);
const root = new URL('../', import.meta.url).pathname;

async function load() {
  const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'r585-')), 'b.cjs');
  await build({ stdin: { contents: "import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import { Piece } from './src/components/match/MatchResultsPanel.jsx'; import Step from './src/components/startWizard/MatchReviewStep.jsx'; export { React, renderToStaticMarkup, Piece, Step };", resolveDir: root, loader: 'jsx' },
    bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' } });
  return require(outfile);
}

const report = { input_no: 1 };
const piece = { piece_no: 2, requirement: 'Churn flag per customer', status: 'partial', confidence: 60, gap: 'no dates', evidence: [{ table: 'main.sales.customers', columns: ['segment', 'region'], why: 'closest column' }],
  known_data_option: { table: 'main.sales.orders', columns: ['amount'] } };

test('REQ-585 ruling 6: a run-results piece renders its evidence, gap and the keep / drop / use known data choice', async () => {
  const { React, renderToStaticMarkup, Piece } = await load();
  const html = renderToStaticMarkup(React.createElement(Piece, { report, piece, chosen: 'drop', saving: false, onChoose: () => {} }));
  assert.match(html, /main\.sales\.customers/);
  assert.match(html, /segment, region/);
  assert.match(html, /Gap: no dates/);
  for (const d of ['keep', 'drop', 'use_known_data']) assert.match(html, new RegExp(`data-match-decision="${d}"`), d);
  assert.match(html, /data-match-decision="drop"[^>]*aria-pressed="true"/);
});

test('REQ-585 ruling 6: the wizard Review step renders no piece, evidence or choice', async () => {
  const { React, renderToStaticMarkup, Step } = await load();
  const draft = { businessName: 'Acme', useCases: [{ input_no: 1, name: 'Churn watch', description: 'who leaves' }] };
  const html = renderToStaticMarkup(React.createElement(Step, { draft, settings: {}, launchParams: () => ({ '01_uc_metadata': 'main.sales.customers' }) }));
  assert.match(html, /Churn watch/);
  assert.doesNotMatch(html, /data-match-piece|data-match-decision|Gap:|aria-pressed/);
});
