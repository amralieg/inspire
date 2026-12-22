// REQ-552 (Amr P247): "tune values from the data processed; Settings option default ticked". (The ROI box half was removed by REQ-780.)
// Runs the real option component, the stored choice and the value maths. Planted must-fail: each is re-run on a mutated copy of its source and the check must reject it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import Module, { createRequire } from 'node:module';
import { readFileSync, mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const require = createRequire(import.meta.url);
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };

// Bundle the option for node, optionally rewriting one source file's text first.
async function option(mutation) {
  const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'r552-')), 'b.cjs');
  const plugin = { name: 'mutate', setup(b) {
    if (!mutation) return;
    b.onLoad({ filter: /tuneFromData\.js$/ }, (a) => {
      const text = readFileSync(a.path, 'utf8');
      assert.ok(text.includes(mutation[0]), 'mutation anchor');
      return { contents: text.replace(mutation[0], mutation[1]), loader: 'js' };
    });
  } };
  await build({ stdin: { contents: "import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import O from './src/components/value/TuneFromDataOption.jsx'; import * as T from './src/lib/tuneFromData.js'; export { React, renderToStaticMarkup, O, T };", resolveDir: root, loader: 'jsx' },
    bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' }, plugins: [plugin] });
  return require(outfile);
}
const optionOk = ({ React, renderToStaticMarkup, O, T }) => {
  store.clear();
  const html = () => renderToStaticMarkup(React.createElement(O, {}));
  assert.match(html(), /<input[^>]*type="checkbox"[^>]*checked=""/, 'ticked by default');
  assert.match(html(), /Tune values from the data/);
  T.writeTuneFromData(false);
  assert.doesNotMatch(html(), /checked=""/, 'an untick is remembered');
  T.writeTuneFromData(true);
  assert.match(html(), /checked=""/);
};

const PLAN = { case_noun: 'case', table: 't', date_column: 'd', days: 365, groupings: [], grouping: '', metrics: [{ id: 'amt', label: 'Amount', column: 'amount', agg: 'avg' }],
  groups: [{ g: 'A', records_per_year: 50000, metrics: { amt: 700 } }, { g: 'B', records_per_year: 30000, metrics: { amt: 500 } }],
  drivers: [{ id: 'risk_avoided', label: 'Losses avoided', verb: 'AVOID RISK', on: true, why: '', asks: [
    { id: 'incidents_per_year', label: 'Cases a year', kind: 'count', source: 'data', metric: 'records' },
    { id: 'cost_per_incident', label: 'Money at risk', kind: 'money', source: 'data', metric: 'amt' },
    { id: 'reduction_pct', label: 'Share stopped', kind: 'pct', source: 'estimate', default: 30 }] }] };
const backendFile = path.join(root, '../backend/lib/valueCasePlan.js');
const planLib = (mutation) => {
  let text = readFileSync(backendFile, 'utf8');
  if (mutation) { assert.ok(text.includes(mutation[0]), 'mutation anchor'); text = text.replace(mutation[0], mutation[1]); }
  const m = new Module(backendFile, null); m.filename = backendFile; m.paths = Module._nodeModulePaths(path.dirname(backendFile));
  m._compile(text, backendFile);
  return m.exports;
};
const planOk = (VCP) => {
  const y = (answers) => VCP.yearlyOf(PLAN, { currency: 'USD', ...answers }).yearly;
  const dflt = y({}); const on = y({ tune_from_data: true }); const off = y({ tune_from_data: false });
  assert.equal(dflt.tuned_from_data, true, 'tuned from the data by default');
  assert.equal(dflt.total.amount, on.total.amount);
  assert.equal(off.tuned_from_data, false);
  assert.notEqual(off.total.amount, on.total.amount, 'untick prices the estimates, not the counted data');
  assert.equal(on.parts[0].inputs.find((i) => i.id === 'incidents_per_year').value, 80000);
};

test('REQ-552 must-keep: the Settings option is ticked by default and remembers an untick', async () => { optionOk(await option()); });
test('REQ-552 must-keep: the value maths use the counted data by default and the estimates when unticked', () => { planOk(planLib()); });
test('REQ-552 call site: Settings renders the option and the value wizard reads the stored choice', () => {
  assert.match(readFileSync(path.join(root, 'src/components/SettingsPanel.jsx'), 'utf8'), /<TuneFromDataOption onChange=\{\(on\) => update\('tuneFromData', on\)\} \/>/);
  assert.match(readFileSync(path.join(root, 'src/lib/valueWizard.js'), 'utf8'), /answers\.tune_from_data \?\? readTuneFromData\(\)/);
});
test('REQ-552 must-fail: an option that defaults unticked, or maths that ignore the choice, are caught', async () => {
  const unticked = await option(["getItem(TUNE_FROM_DATA_KEY) !== 'false'", "getItem(TUNE_FROM_DATA_KEY) === 'true'"]);
  assert.throws(() => optionOk(unticked), /ticked by default/);
  assert.throws(() => planOk(planLib(['!(answers && answers.tune_from_data === false)', 'true'])));
  assert.throws(() => planOk(planLib(['!(answers && answers.tune_from_data === false)', 'false'])));
});
