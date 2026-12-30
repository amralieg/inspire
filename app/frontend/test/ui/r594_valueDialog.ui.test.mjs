// REQ-594a/e/f/g/k: the value dialog pieces, rendered on the server (no browser): the live formula footer on every step, the terms tick
// under the text, the Y1-Y3 projection chart with CAPEX and OPEX, the per-use-case chart set with RAG, and where the consultant saving shows.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'r594-'));
let n = 0;
// One bundle per component, so a missing component fails its own test only.
async function load(file, name) {
  const outfile = path.join(dir, `b${(n += 1)}.cjs`);
  try {
    await build({
      stdin: { contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as ${name} } from '${file}';`, resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
      bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
    });
  } catch (err) {
    assert.fail(`${file} could not be built: ${String(err.message).split('\n').slice(0, 2).join(' ')}`);
  }
  const b = createRequire(import.meta.url)(outfile);
  return (props) => b.renderToStaticMarkup(b.createElement(b[name], props));
}
const src = (rel) => readFileSync(path.join(root, rel), 'utf8');

const PLAN = { case_noun: 'record', groups: [{ g: 'A', records_per_year: 9000 }, { g: 'B', records_per_year: 3000 }], economic_factors: [],
  drivers: [{ id: 'risk_avoided', label: 'Losses avoided', verb: 'AVOID RISK', asks: [] }, { id: 'time_saved', label: 'Time saved', verb: 'REDUCE COST', asks: [] }] };
const ANSWERS = { currency: 'USD', attribution_pct: 100, drivers: { risk_avoided: { on: true, inputs: {} }, time_saved: { on: true, inputs: {} } }, story: {} };
const YEARLY = { verb: 'AVOID RISK', currency: 'USD', total: { unit: 'USD', amount: 1.5e6 },
  parts: [{ id: 'risk_avoided', label: 'Losses avoided', verb: 'AVOID RISK', amount: 1.2e6 }, { id: 'time_saved', label: 'Time saved', verb: 'REDUCE COST', amount: 300000 }],
  projection: { years: [{ year: 1, low: 300000, likely: 600000, high: 900000 }, { year: 2, low: 600000, likely: 1200000, high: 1500000 }, { year: 3, low: 750000, likely: 1500000, high: 2000000 }],
    payback_months: 8, roi_3y: 2.1 } };

test('T-594-e-01: the terms tick sits under the terms text, and Accept and save stays off until it is ticked', async () => {
  const render = await load('./src/components/valueWizard/StepSave.jsx', 'StepSave');
  const html = render({ plan: PLAN, answers: ANSWERS, yearly: YEARLY, calculated: true, onAccept: () => {} });
  const text = html.indexOf('data-value-disclaimer');
  const tick = html.indexOf('data-value-accept');
  assert.ok(text > 0 && tick > 0);
  assert.ok(tick > text, 'the tick box comes after (below) the terms text');
  // REQ-650: Accept and save sits in the dialog footer, off until the tick is on (StepSave no longer renders it)
  assert.match(src('src/components/CalculateValueDialog.jsx'), /disabled=\{!accepted \|\| busy\}[^>]*>\{busy \? 'Saving\.\.\.' : 'Accept and save'\}/, 'not ticked: Accept and save is off');
});

test('T-594-e-02: ticking the terms box approves it and enables the next step; unticked it stays off with a hint', async () => {
  const render = await load('./src/components/valueWizard/StepSave.jsx', 'StepSave');
  const base = { plan: PLAN, answers: ANSWERS, yearly: YEARLY, calculated: true, onAccepted: () => {}, onInclude: () => {} };
  const off = render({ ...base, accepted: false });
  const on = render({ ...base, accepted: true });
  assert.doesNotMatch(off.match(/<input[^>]*data-value-accept[^>]*>/)[0], /checked=""/, 'unticked box');
  assert.match(off, /Tick accept to proceed/);
  assert.match(on.match(/<input[^>]*data-value-accept[^>]*>/)[0], /checked=""/, 'ticked box');
  assert.doesNotMatch(on, /Tick accept to proceed/, 'the hint goes once ticked');
  const dialog = src('src/components/CalculateValueDialog.jsx');
  assert.match(dialog, /onAccepted=\{setAccepted\}/, 'the tick drives the dialog state');
  assert.match(dialog, /disabled=\{!accepted \|\| busy\} onClick=\{acceptAndSave\}/, 'the next step needs the tick');
});

test('T-594-a-03: the formula footer shows the whole total as terms with the volume read from the data', async () => {
  const render = await load('./src/components/valueWizard/FormulaFooter.jsx', 'FormulaFooter');
  const html = render({ plan: PLAN, answers: ANSWERS, yearly: YEARLY, status: 'ready' });
  assert.match(html, /data-value-formula-footer/);
  assert.match(html, /data-formula-term="volume"[^>]*data-term-source="data"/);
  assert.match(html, /Losses avoided/);
  assert.match(html, /\$1\.5M/);
  const empty = render({ plan: PLAN, answers: ANSWERS, yearly: null, status: 'loading' });
  assert.match(empty, /Not set/, 'no preview yet: Not set, never an old amount');
});

test('T-594-a-04: the dialog renders the formula bar under its title, above the steps, on every step (no page condition); REQ-773 moved it from the footer', () => {
  const dialog = src('src/components/CalculateValueDialog.jsx');
  assert.match(dialog, /import FormulaBar from '\.\/valueWizard\/FormulaBar\.jsx'/);
  const top = dialog.slice(dialog.indexOf('below={('), dialog.indexOf('below={(') + 1500);
  assert.match(top, /<FormulaBar /, 'the below prop holds the formula');
  assert.ok(top.indexOf('<FormulaBar ') < top.indexOf('<WizardStepper'), 'the formula is above the steps list');
  assert.match(src('src/components/WizardStepper.jsx'), /<ol aria-label="Steps"/, 'the shared stepper labels the steps list');
  assert.doesNotMatch(top, /page\s*[!=]==\s*'[a-z]+'\s*&&\s*<FormulaBar/, 'not limited to one page');
  // REQ-782-02 (replaces RC6-VAL-01): the formula bar shows on every step, also while the plan is read, with an empty plan.
  assert.match(top, /<div className="mt-2"><FormulaBar plan=\{plan \|\| NO_PLAN\} answers=\{answers \|\| NO_ANSWERS\}/, 'the formula bar needs no read plan');
  assert.doesNotMatch(top, /\bready\s*&&\s*<div[^>]*><FormulaBar/, 'no ready condition on the formula bar');
  assert.doesNotMatch(dialog.slice(dialog.indexOf('footer={(')), /Formula(Bar|Footer)/, 'the footer no longer holds the formula');
});

test('T-594-f-02: the projection chart draws Y1, Y2, Y3 with CAPEX and OPEX and the payback RAG', async () => {
  const render = await load('./src/components/value/ProjectionChart.jsx', 'ProjectionChart');
  const html = render({ projection: YEARLY.projection, economics: { build_cost: 200000, run_cost_per_year: 40000 }, currency: 'USD' });
  assert.match(html, /data-projection-chart/);
  assert.equal((html.match(/data-projection-bar=/g) || []).length, 3);
  for (const y of ['Y1', 'Y2', 'Y3', 'CAPEX', 'OPEX']) assert.ok(html.includes(y), `${y} is labelled`);
  assert.match(html, /data-payback[^>]*data-rag="green"/, '8 months payback is green');
});

test('T-594-g-03: the chart set for a slow-ramp risk-led use case leads with the projection, then the loss curve, and every number carries a RAG (REQ-824)', async () => {
  const render = await load('./src/components/valueWizard/ValueCharts.jsx', 'ValueCharts');
  const html = render({ plan: PLAN, answers: ANSWERS, yearly: YEARLY, range: { low: 100000, high: 2000000 } });
  const kinds = [...html.matchAll(/data-chart-kind="([a-z_]+)"/g)].map((m) => m[1]);
  assert.equal(kinds[0], 'projection_bars');
  assert.equal(kinds[1], 'loss_curve');
  assert.ok(kinds.includes('projection_bars') && kinds.includes('parts_bars'));
  assert.match(html, /data-value-total[^>]*data-rag="green"/, '1.5M inside its range is green');
  assert.match(html, /transition|animate/, 'bars and curves animate when a number moves');
});

test('T-594-k-02: the consultant saving shows on Results, Monitor and in the docs', () => {
  for (const rel of ['src/components/ValueTotalsPanel.jsx', 'src/pages/MonitorPage.jsx', 'src/lib/docgen/agentModel.js']) {
    assert.match(src(rel), /consultantSaved/, `${rel} uses consultantSaved`);
  }
  assert.match(src('src/components/ValueTotalsPanel.jsx'), /data-consultant-saved/);
});
