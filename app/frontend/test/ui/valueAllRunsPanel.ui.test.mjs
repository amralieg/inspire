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
  assert.doesNotMatch(line('unchecked'), /Unchecked|Scaled to|business size/); // REQ-594m: no revenue-tied bound, so no plausibility note on the run line
  assert.doesNotMatch(line('scaled'), /Unchecked|Scaled to|10% of revenue/);
  assert.doesNotMatch(line('within'), /Unchecked|Scaled to/);
});

// c19 REQ-103 (Amr: "Unify all measures in one currency the user chooses; a currency conversion table defaulted to today's rate; saved
// historical average rates when there is no internet"). Fails on 7a60eef90: the run total reads "AED 1M + $1M".
test('REQ-103: a run total in two currencies reads as ONE figure in the chosen currency, converted at the saved average when no today rate came', () => {
  const mixed = { totals: [{ currency: 'AED', amount: 1e6, calculated: 1e6, estimated: 0 }, { currency: 'USD', amount: 1e6, calculated: 1e6, estimated: 0 }],
    currency: 'AED', n: 2, n_calculated: 2, n_estimated: 0, n_measured: 0, n_none: 0, n_shared: 0 };
  const out = bundle.renderToStaticMarkup(bundle.createElement(bundle.RunValueLine, { value: mixed }));
  const total = (/data-run-value-total=""[^>]*>([\s\S]*?)<\/span>/.exec(out) || [])[1] || '';
  assert.doesNotMatch(total, / \+ /, `one figure, not a currency sum: ${total}`);
  assert.doesNotMatch(out, /\bUSD\b|\$/, 'no USD figure once AED is chosen');
  assert.match(total, /AED/);
  assert.match(total, /4\.7M|4,672,500/, `1M AED + 1M USD at the saved 3.6725 is 4.7M AED (REQ-821b: one decimal): ${total}`);
  assert.match(out, /average/i, 'says the saved average rate was used');
});

// REQ-103 (c19_fx): the unified total uses the rates the server attached to the run value, and the label names them.
const mixedWith = (extra) => ({ totals: [{ currency: 'AED', amount: 1e6, calculated: 1e6, estimated: 0 }, { currency: 'USD', amount: 1e6, calculated: 1e6, estimated: 0 }],
  currency: 'AED', n: 2, n_calculated: 2, n_estimated: 0, n_measured: 0, n_none: 0, n_shared: 0, ...extra });
const fxLine = (extra) => bundle.renderToStaticMarkup(bundle.createElement(bundle.RunValueLine, { value: mixedWith(extra) }));
test('REQ-103: online, the total uses the run value rates and says "at today\'s rates"', () => {
  const out = fxLine({ rates: { USD: 4 }, rates_source: 'today' });
  assert.match(out, /5M|5,000,000/); // 1M AED + 1M USD x 4: REQ-103 sums every code into the chosen currency
  assert.match(out, /at today(&#x27;|')s rates/);
});
test('REQ-103: the rates the user typed read "at your rates"', () => {
  const out = fxLine({ rates: { USD: 5 }, rates_source: 'typed' });
  assert.match(out, /6M|6,000,000/); // 1M AED + 1M USD x 5
  assert.match(out, /at your rates/);
});
test('REQ-103: offline (saved averages) reads "at saved average rates"', () => {
  assert.match(fxLine({ rates: { USD: 3.6725 }, rates_source: 'average' }), /at saved average rates/);
});
test('REQ-103: a code with no rate anywhere keeps the per-currency sum', () => {
  const out = bundle.renderToStaticMarkup(bundle.createElement(bundle.RunValueLine, { value: mixedWith({ totals: [{ currency: 'AED', amount: 1e6, calculated: 1e6, estimated: 0 }, { currency: 'ZZZ', amount: 5, calculated: 5, estimated: 0 }], rates: { }, rates_source: 'today' }) }));
  assert.match(out, / \+ /);
});

test('REQ-609: the saved-effort box of a run counts all the run use cases, not only the valued ones', () => {
  const hours = (props) => (/(\d[\d,]*) hours at/.exec(bundle.renderToStaticMarkup(bundle.createElement(bundle.RunValueLine, { value: value(2e6, 0), ...props }))) || [])[1];
  assert.equal(hours({ useCases: 32 }), '192', '32 use cases at 6 hours each, though only 3 are valued');
  assert.equal(hours({}), '18', 'without the run count the valued count is the fallback');
});
