// REQ-439: a value aggregation at run level and across all runs, and each card says how its number was reached.
// The server's runOf and mergeRuns sum saved values; the run panel, the all-runs panel and the card's "How we got this number" render them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'req439-'));
const outfile = path.join(dir, 'bundle.cjs');
await build({
  stdin: {
    contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server';
export { AllRunsValuePanel, RunValuePanel } from './src/components/ValueTotalsPanel.jsx';
export { default as ValueHow } from './src/components/ValueHow.jsx';
export { runOf, mergeRuns } from '../backend/lib/valueTotals.js';
export { versionOf } from '../backend/lib/valueAnswers.js';`,
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  // The "How" view is a toggle: the test renders it already open (the one useState(false) of ValueHow becomes true).
  plugins: [{ name: 'open-how', setup(pb) { pb.onLoad({ filter: /ValueHow\.jsx$/ }, (a) => ({ contents: readFileSync(a.path, 'utf8').replace('useState(false)', 'useState(true)'), loader: 'jsx' })); } }],
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty', '.json': 'json' },
});
const b = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });
const render = (C, props) => b.renderToStaticMarkup(b.createElement(C, props));

const saved = (table, amount, calculated) => b.versionOf({
  version: 1,
  answers: JSON.stringify({ shape: 2, currency: 'USD', attribution_pct: 100, calculated, plan: { basis: 'use_case', table, case_filter: null, groups: [{ g: 'a' }] } }),
  yearly: JSON.stringify({ verb: 'REDUCE COST', currency: 'USD', calculated, estimated: !calculated, total: { unit: 'USD', amount }, parts: [{ id: 'p', label: 'Saved', verb: 'REDUCE COST', amount }] }),
});
const runOf = (entries) => { const m = new Map(Object.entries(entries)); return b.runOf({ ids: [...m.keys()], saved: m, estimates: {}, measured: {}, noTable: new Set() }); };
// Run one: 3M reviewed + 1M provisional. Run two: 2M reviewed, from other tables so nothing overlaps.
const one = runOf({ 'N01-U01': saved('main.s.a', 3e6, true), 'N01-U02': saved('main.s.b', 1e6, false) });
const two = runOf({ 'N01-U01': saved('main.s.c', 2e6, true) });
const all = b.mergeRuns([one.run, two.run], [one.use_cases, two.use_cases]);

test('REQ-439 must-keep: the run total is the sum of its use cases with the calculated and estimated counts; all runs is the sum of the runs', () => {
  assert.equal(one.run.totals[0].amount, 4e6);
  assert.equal(one.run.n_calculated, 1);
  assert.equal(one.run.n_estimated, 1);
  assert.equal(all.totals[0].amount, 6e6);
  assert.equal(all.n_calculated, 2);
  const runPanel = render(b.RunValuePanel, { run: one.run, useCases: one.use_cases, nameOf: (id) => id });
  assert.match(runPanel, /data-total-amount="" class="[^"]*">\$4M</);
  assert.match(runPanel, /1 reviewed calculation/);
  const allPanel = render(b.AllRunsValuePanel, { reply: { all, runs: [] }, total: 2 });
  assert.match(allPanel, /data-total-amount="" class="[^"]*">\$6M</);
  assert.match(allPanel, /Business value across all runs/);
});

test('REQ-439 must-keep: a card has a "How we got this number" view whose parts are inputs × inputs = amount, with the groups covered', () => {
  const yearly = { calculated: true, currency: 'USD', total: { unit: 'USD', amount: 2e6 }, case_noun: 'review case', attribution_pct: 100, groups: { grouping_label: 'By region', covered: 3, of: 3 },
    parts: [{ id: 'p1', label: 'Time saved', amount: 2e6, inputs: [{ id: 'a', kind: 'count', value: 1000, label: 'cases', source: 'data' }, { id: 'b', kind: 'money', value: 2000, label: 'per case', source: 'estimate' }] }] };
  const out = render(b.ValueHow, { yearly });
  assert.match(out, /data-how-part="p1"/);
  assert.equal((out.match(/data-chip="data"/g) || []).length, 1);
  assert.equal((out.match(/data-chip="estimate"/g) || []).length, 1);
  assert.match(out, /×/);
  assert.match(out, /= \$2M/);
  assert.match(out, /3 of 3 groups covered/);
});

test('REQ-439 must-fail: a planted valueTotals.js whose mergeRuns drops the runs does not reach the all-runs total', async () => {
  const d = mkdtempSync(path.join(os.tmpdir(), 'req439m-'));
  const out = path.join(d, 'm.cjs');
  await build({
    stdin: { contents: "export { runOf, mergeRuns } from '../backend/lib/valueTotals.js';", resolveDir: root, loader: 'js', sourcefile: 'm.js' },
    plugins: [{ name: 'plant', setup(pb) { pb.onLoad({ filter: /valueTotals\.js$/ }, (a) => {
      const src = readFileSync(a.path, 'utf8');
      const planted = src.replace('return { totals: totalsOf(countable(all).counted), ...counts };', 'return { totals: totalsOf([]), ...counts };');
      assert.notEqual(planted, src, 'the plant must change the module');
      return { contents: planted, loader: 'js' };
    }); } }],
    bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'silent', loader: { '.json': 'json' },
  });
  const m = createRequire(import.meta.url)(out);
  rmSync(d, { recursive: true, force: true });
  const bad = m.mergeRuns([one.run, two.run], [one.use_cases, two.use_cases]);
  assert.notEqual(bad.totals[0]?.amount, 6e6);
});
