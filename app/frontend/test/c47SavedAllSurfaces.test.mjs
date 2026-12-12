import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// F18 / REQ-594k / REQ-AUD-12: one run, every surface computes the same effort-saved hours and cost.
// Fixture: 10 use cases that each carry a Discovery notebook and generated docs, none with a live MVP build. 10 x 6 h + 0 MVPs + 10 docs x 16 h = 220 h.
const root = new URL('../', import.meta.url).pathname;
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'saved-all-')), 'm.cjs');
await build({
  stdin: {
    contents: "import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import * as metrics from './src/components/RunMetrics.jsx'; import { consultantSaved, consultantCounts } from './src/lib/consultantSaved.js'; import { buildAgentModel } from './src/lib/docgen/agentModel.js'; export { React, renderToStaticMarkup, metrics, consultantSaved, consultantCounts, buildAgentModel };",
    resolveDir: root, loader: 'jsx',
  },
  outfile, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', loader: { '.js': 'jsx' }, logLevel: 'error',
});
const { React, renderToStaticMarkup, metrics, consultantSaved, consultantCounts, buildAgentModel } = createRequire(import.meta.url)(outfile);

const rows = Array.from({ length: 10 }, (_, i) => ({ No: `N01-U${String(i + 1).padStart(2, '0')}`, Name: `Case ${i}`, usecase: `Case ${i}`, 'Business Domain': 'Sales', Subdomain: 'S',
  notebook_path: `/Workspace/d${i}.ipynb`, docs_generated_at: '2026-12-01T00:00:00Z', mvp_live: false }));
const HOURS = 220;
const COST = HOURS * 250;

test('C47-CUJ-C-F18: Results counts, Start run box, Start overall band and the docs model give the same hours and cost for one run', () => {
  const counts = consultantCounts({ useCases: rows.length, mvpsLive: 0, docs: rows.length });
  const results = consultantSaved(counts);
  assert.deepEqual([results.hours, results.amount], [HOURS, COST]);
  const box = renderToStaticMarkup(React.createElement(metrics.RunBoxes, { status: 'done', score: 7, value: null, valueKnown: true, uses: 10, mvps: 0, docs: 10 }));
  assert.match(box, new RegExp(`${HOURS} consultant hours`));
  const band = renderToStaticMarkup(React.createElement(metrics.OverallBand, { runs: [{ uses: 10, mvps: 0, docs: 10, score: 7, value: null }], valueKnown: true, all: null }));
  assert.match(band, new RegExp(`${HOURS} h`));
  const m = buildAgentModel({ businessName: 'Acme', useCases: rows, values: {}, summary: [], foundations: [], language: 'English', date: '2026-12-01' });
  assert.deepEqual([m.value.consultant.hours, m.value.consultant.amount], [HOURS, COST], 'the docs count live MVPs and documents like Results, not Discovery notebooks');
});

test('F18: the Monitor feeds the same counts (live MVPs and documents), not a notebook count', () => {
  const monitor = readFileSync(new URL('../src/pages/MonitorPage.jsx', import.meta.url), 'utf8');
  assert.match(monitor, /consultantCounts\(\{[^}]*mvpsLive: portfolio[^}]*docs:/);
  assert.doesNotMatch(monitor, /filter\(\(u\) => u\.mvp\)/);
});
