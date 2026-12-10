import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// RC11K3-W03-01: the Save step of a revenue-led value (ramp curve plus one line per kind) scrolled at 1280x800 (621 px in 550 px). Rendered to
// static markup so the height-driving structure is tested without a browser; the browser fit check is fx100SaveFitLive.ui.test.mjs (serverless CI).
const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'save-fit-'));
const outfile = path.join(dir, 'save.cjs');
await build({
  stdin: {
    contents: [
      "export { createElement } from 'react';",
      "export { renderToStaticMarkup } from 'react-dom/server';",
      "export { default as StepSave } from './src/components/valueWizard/StepSave.jsx';",
    ].join('\n'),
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const lib = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });

const input = (id, label, kind, value) => ({ id, label, kind, value });
const part = (id, label, verb, amount) => ({ id, label, verb, amount, inputs: [input(`${id}_a`, 'Yearly revenue touched', 'money', 18000000), input(`${id}_b`, 'Out of 100, how much does it grow?', 'pct', 2)] });
const plan = { drivers: ['revenue_uplift', 'cost_cut', 'time_saved', 'risk_avoided'].map((id) => ({ id, label: id, verb: 'GROW REVENUE', on: true, asks: [] })) };
const answers = { currency: 'USD', attribution_pct: 60, drivers: Object.fromEntries(plan.drivers.map((d) => [d.id, { on: true, inputs: {} }])) };
const yearly = { verb: 'GROW REVENUE', currency: 'USD', total: { unit: 'USD', amount: 216000 },
  parts: [part('revenue_uplift', 'Customers kept', 'GROW REVENUE', 120000), part('cost_cut', 'Fees avoided', 'REDUCE COST', 40000),
    part('time_saved', 'Analyst time saved', 'REDUCE COST', 30000), part('risk_avoided', 'Losses avoided', 'AVOID RISK', 26000)] };
const html = lib.renderToStaticMarkup(lib.createElement(lib.StepSave, { plan, answers, yearly, calculated: true, accepted: false, onAccepted() {}, include: true, onInclude() {} }));
const summary = /<div data-accept-summary[\s\S]*?<\/ul>/.exec(html)[0];

test('the ramp curve is no taller than 2rem', () => {
  assert.match(html, /data-curve="ramp_curve"/);
  assert.doesNotMatch(html, /<svg[^>]*class="h-12 /, 'a 3rem curve pushes the Save step past 550 px');
});

test('each kind is one line: its inputs are in the tooltip, not a second visible line', () => {
  const rows = summary.match(/<li data-kind-amount-row/g) || [];
  assert.equal(rows.length, 4);
  assert.doesNotMatch(summary, /class="block truncate/, 'a second line per kind adds a row of height each');
  assert.match(summary, /title="[^"]*Yearly revenue touched/, 'the inputs stay readable as the tooltip');
});

test('REQ-496b-r: RC11K5-K03b-03: the Save step spends no visible line on a heading or a two-line explainer (605 vs 550 px at 1280x800)', () => {
  assert.match(summary, /<p class="sr-only">Every kind in this value/, 'the kinds heading is screen-reader only');
  const explainer = /data-step-explainer[^>]*>([^<]*)</.exec(html)[1];
  assert.ok(explainer.length <= 100, `one-line explainer, got ${explainer.length} chars`);
});
