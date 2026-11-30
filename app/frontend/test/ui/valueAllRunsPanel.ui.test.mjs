// REQ-480 (FX-75): the all-runs panel shows totals only, and a large amount reads in full.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'all-runs-'));
const outfile = path.join(dir, 'panel.cjs');
await build({
  stdin: {
    contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { AllRunsValuePanel, RunValuePanel, RunValueLine } from './src/components/ValueTotalsPanel.jsx'; export { moneyText } from './src/components/ValueBox.jsx';",
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const bundle = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });

const value = (calculated, estimated, extra = {}) => ({ totals: [{ currency: 'USD', amount: calculated + estimated, calculated, estimated }], n: 3, n_calculated: calculated ? 1 : 0, n_estimated: estimated ? 1 : 0, n_measured: 0, n_none: 0, n_shared: 0, ...extra });
const NONE = { totals: [], n: 2, n_calculated: 0, n_estimated: 0, n_measured: 0, n_none: 2, n_shared: 0 };
const REPLY = { runs: [
  { session_id: '1', name: 'Calc', ...value(2e6, 0), run_value: value(2e6, 0) },
  { session_id: '2', name: 'Est', ...value(0, 3e6), run_value: value(0, 3e6) },
  { session_id: '3', name: 'Empty', ...NONE, run_value: NONE },
], all: value(2e6, 3e6), cap: 20 };
const html = (props = {}) => bundle.renderToStaticMarkup(bundle.createElement(bundle.AllRunsValuePanel, { reply: { ...REPLY, ...props } }));

test('25,000,000 renders as the real amount, no cap', () => {
  assert.equal(bundle.moneyText('USD', 25000000), '$25M');
  assert.equal(bundle.moneyText('USD', 20000000), '$20M');
  const big = value(25e6, 0);
  assert.match(html({ all: big, runs: [{ session_id: '1', name: 'Big', ...big, run_value: big }] }), /\$25M/);
  assert.doesNotMatch(html({ all: big, runs: [{ session_id: '1', name: 'Big', ...big, run_value: big }] }), /20M\+/);
});

test('the all-runs panel has no By run bar or legend', () => {
  const out = html();
  assert.doesNotMatch(out, /data-bar-legend="By run"/);
  assert.doesNotMatch(out, />By run</);
  assert.doesNotMatch(out, /data-bar-legend="Reviewed calculations vs provisional estimates"/);
  assert.match(out, /ALL RUNS/);
});

test('the all-runs panel has no per-run table; each run total lives in its run-value box, green when calculated, amber when estimated, grey when empty', () => {
  const out = html();
  assert.equal((out.match(/<th /g) || []).length, 0);
  assert.doesNotMatch(out, /data-all-runs-row/);
  const box = (run) => bundle.renderToStaticMarkup(bundle.createElement(bundle.RunValueLine, { value: run.run_value }));
  const [calc, est, none] = REPLY.runs.map(box);
  assert.match(calc, /data-run-value-box/);
  assert.match(calc, /data-run-value-state="calculated"/);
  assert.match(est, /data-run-value-state="estimated"/);
  assert.match(none, /data-run-value-state="not-calculated"/);
  assert.match(none, /data-run-value-state="not-calculated"[^>]*text-neutral-fg[^>]*>Not calculated</);
});

test('REQ-594 L7: the run line says Unchecked: no business size or Scaled to 10% of revenue from the review plausibility', () => {
  const line = (plausibility) => bundle.renderToStaticMarkup(bundle.createElement(bundle.RunValueLine, { value: value(2e6, 0, { review: { ai_checked: true, reason: '', plausibility } }) }));
  assert.match(line('unchecked'), /Unchecked: no business size/);
  assert.match(line('scaled'), /Scaled to 10% of revenue/);
  assert.doesNotMatch(line('within'), /Unchecked|Scaled to/);
});
