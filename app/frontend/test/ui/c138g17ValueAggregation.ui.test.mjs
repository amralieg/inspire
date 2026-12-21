// c138g17: value aggregation at card and run level (REQ-1442, REQ-024, REQ-025, REQ-439, REQ-443, REQ-487, REQ-1552).
// Component contracts rendered to static markup; the live behaviour is walked by the coordinator after the merge.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'c138g17-'));
const outfile = path.join(dir, 'bundle.cjs');
await build({
  stdin: {
    contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server';
export { AllRunsValuePanel, RunValuePanel, RunValueLine } from './src/components/ValueTotalsPanel.jsx';
export { default as BackgroundRunBar } from './src/components/BackgroundRunBar.jsx';
export { default as CardValueLine } from './src/components/CardValueLine.jsx';
export { ValueBulkBar } from './src/components/ValueBulkBar.jsx';
export { runValueTotal } from './src/lib/runValueTotal.js';`,
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const b = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });
const render = (C, props) => b.renderToStaticMarkup(b.createElement(C, props));

const value = (calculated, estimated, extra = {}) => ({ totals: [{ currency: 'USD', amount: calculated + estimated, calculated, estimated }], n: 3, n_calculated: calculated ? 1 : 0, n_estimated: estimated ? 1 : 0, n_measured: 0, n_none: 0, n_shared: 0, ...extra });

test('REQ-1442: the all-runs panel carries a Close X only when the page can close it', () => {
  const reply = { runs: [], all: value(2e6, 3e6), cap: 20 };
  const open = render(b.AllRunsValuePanel, { reply, onClose() {} });
  assert.match(open, /aria-label="Close value across all runs"/);
  assert.doesNotMatch(render(b.AllRunsValuePanel, { reply }), /Close value across all runs/);
});

test('REQ-487: the all-runs panel is the one number, no per-run list or run names, even with several runs', () => {
  const runs = ['Alpha Bakery', 'Beta Foods', 'Gamma Retail'].map((name, i) => ({ session_id: String(i), name, ...value(1e6, 0), run_value: value(1e6, 0) }));
  const out = render(b.AllRunsValuePanel, { reply: { runs, all: value(3e6, 0), cap: 20 } });
  assert.match(out, /ALL RUNS/);
  assert.match(out, /\$3M/);
  assert.doesNotMatch(out, /Alpha Bakery|Beta Foods|Gamma Retail|<table|<th |data-all-runs-row/);
});

test('REQ-439, REQ-025: a run shows its total, the calculated vs estimated split, counts and what its MVPs saved', () => {
  const run = value(2e6, 1e6, { n_calculated: 2, n_estimated: 1, n_mvps: 2, saved: [{ kind: 'money', unit: 'USD', amount: 4e5 }] });
  const out = render(b.RunValuePanel, { run, useCases: {}, nameOf: (id) => id });
  assert.match(out, /\$3M/);
  assert.match(out, /data-bar-legend="Reviewed calculations vs provisional estimates"/);
  assert.match(out, /2 reviewed calculations/);
  assert.match(out, /from 2 MVPs/);
  assert.match(out, /Saved/);
  assert.match(out, /\$400K/);
  // must keep: a run with no value says so and adds nothing
  assert.match(render(b.RunValueLine, { value: { totals: [], n: 2, n_calculated: 0, n_estimated: 0 } }), /data-run-value-state="not-calculated"/);
});

test('REQ-024: the card value line shows the use case value at stake, and Calculate when it has none', () => {
  const yearly = { verb: 'Save', total: { unit: 'USD', amount: 1.2e6 }, calculated: true };
  assert.match(render(b.CardValueLine, { yearly, summary: null }), /\$1\.2M/);
  const none = render(b.CardValueLine, { yearly: null, summary: null, canCalculate: true, onCalculate() {} });
  assert.match(none, /Calculate/);
  assert.doesNotMatch(none, /\$\d/);
});

test('REQ-530: the run value total counts only what the server counted', () => {
  const vt = { run: { totals: [{ currency: 'USD', amount: 5e6 }] }, use_cases: { a: { status: 'calculated', currency: 'USD', amount: 3e6 }, b: { status: 'estimated', currency: 'USD', amount: 2e6, counted: false }, c: { status: 'none' } } };
  assert.deepEqual(b.runValueTotal(vt), { amount: 5e6, currency: 'USD', n: 1 });
  assert.equal(b.runValueTotal({ run: { totals: [] } }), null);
});

test('REQ-443, REQ-1552: the background bar reads the same done and total in its text and its meter; Stop while running, Dismiss when finished', () => {
  const bar = (props) => render(b.BackgroundRunBar, { barAttrs: { 'data-value-bg': '' }, textAttrs: {}, meterLabel: 'Value progress', text: `${props.done} of ${props.total} calculated`, onOpen() {}, onStop() {}, onDismiss() {}, ...props });
  for (const [done, total] of [[0, 1], [3, 6], [6, 6]]) {
    const out = bar({ running: done < total, done, total });
    assert.match(out, new RegExp(`${done} of ${total} calculated`));
    assert.match(out, new RegExp(`aria-valuenow="${done}"[^>]*aria-valuemax="${total}"`));
    assert.match(out, new RegExp(`width:${Math.round((done / total) * 100)}%`));
    assert.match(out, />Open</);
    assert.equal(/>Stop</.test(out), done < total);
    assert.equal(/>Dismiss</.test(out), done === total);
  }
  assert.match(bar({ running: true, done: 0, total: 0 }), /width:0%/);
});

test('REQ-443: the bulk bar offers Calculate for the ticked use cases and disables it while a run is busy', () => {
  assert.equal(render(b.ValueBulkBar, { shown: 5, selected: 0, onSelectAll() {}, onClear() {} }), '');
  const on = render(b.ValueBulkBar, { shown: 5, selected: 3, onSelectAll() {}, onClear() {}, onCalculate() {} });
  assert.match(on, /Calculate value for 3/);
  const busy = render(b.ValueBulkBar, { shown: 5, selected: 3, onSelectAll() {}, onClear() {}, onCalculate() {}, calcBusy: 'Calculating 2 of 3' });
  assert.match(busy, /disabled=""[^>]*title="Calculating 2 of 3"|title="Calculating 2 of 3"[^>]*disabled=""/);
});
