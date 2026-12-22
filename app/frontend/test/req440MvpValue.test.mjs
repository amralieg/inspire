// REQ-440: the MVP wizard reuses the value wizard: one saved value per use case, and the MVP's measured money wins once the MVP has run.
// Server: useCaseOf and runOf take the measured money over the saved value. Page: the real MvpValuePanel (the Review step's value panel) renders
// the measured, calculated and no-value cases. Only its two data reads are stubbed (useValueRead, useCalculatedValues).
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'req440-'));
const outfile = path.join(dir, 'bundle.cjs');
await build({
  stdin: {
    contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server';
export { default as MvpValuePanel } from './src/components/MvpValuePanel.jsx';
export { runOf } from '../backend/lib/valueTotals.js';
export { versionOf } from '../backend/lib/valueAnswers.js';`,
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  plugins: [{ name: 'stub-reads', setup(pb) {
    pb.onLoad({ filter: /MvpValuePanel\.jsx$/ }, (a) => ({ loader: 'jsx', contents: readFileSync(a.path, 'utf8')
      .replace('useValueRead(apiFetch', 'globalThis.__req440.read(apiFetch').replace('useCalculatedValues({', 'globalThis.__req440.calc({') }));
  } }],
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty', '.json': 'json' },
});
const b = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });

const ID = 'N01-U01';
const yearly = (amount, calculated = true) => ({ verb: 'REDUCE COST', currency: 'USD', calculated, estimated: !calculated, total: { unit: 'USD', amount }, parts: [] });
const savedEntry = (amount) => ({ version: 2, answers: { shape: 2, currency: 'USD', calculated: true }, yearly: yearly(amount) });
function panel(summary, saved) {
  globalThis.__req440 = {
    read: () => ({ run: { totals: [] }, use_cases: summary ? { [ID]: summary } : {} }),
    calc: () => ({ byId: saved ? { [ID]: saved } : {}, loaded: true, savedOf: () => saved || null, run: async () => ({}), undo: async () => ({}) }),
  };
  const uc = { id: ID, Name: 'Reduce review time', 'Tables Involved': 'main.s.cases' };
  return b.renderToStaticMarkup(b.createElement(b.MvpValuePanel, { uc, sessionId: '7', settings: { inspireDatabase: 'main.inspire', warehouseId: 'w' }, apiFetch: async () => ({}), apiPostJson: async () => ({}), measure: null }));
}

test('REQ-440 must-keep: the saved value is one per use case and the MVP measured money wins over it, in the run totals and in the panel', () => {
  const saved = b.versionOf({ version: 1, answers: JSON.stringify({ shape: 2, currency: 'USD', calculated: true, plan: { basis: 'use_case', table: 'main.s.cases', case_filter: null, groups: [{ g: 'a' }] } }),
    yearly: JSON.stringify(yearly(2e6)) });
  const sums = (measured) => b.runOf({ ids: [ID], saved: new Map([[ID, saved]]), estimates: {}, measured, noTable: new Set() });
  const before = sums({});
  assert.equal(before.use_cases[ID].status, 'calculated');
  assert.equal(before.run.totals[0].amount, 2e6);
  const after = sums({ [ID]: { verb: 'REDUCE COST', entries: [{ kind: 'money', unit: 'USD', amount: 5e6 }] } });
  assert.equal(after.use_cases[ID].status, 'measured');
  assert.equal(after.run.totals[0].amount, 5e6, 'measured replaces the saved 2M, never adds to it');

  const measured = panel({ status: 'measured', verb: 'REDUCE COST', amount: 5e6, currency: 'USD' }, savedEntry(2e6));
  assert.match(measured, /data-value-box-state="measured"/);
  assert.match(measured, /\$5M/);
  assert.doesNotMatch(measured, /\$2M/);
  assert.match(measured, /measured by the MVP, so it cannot be edited here/);
  assert.doesNotMatch(measured, />Edit</);

  const calc = panel({ status: 'calculated', verb: 'REDUCE COST', amount: 2e6, currency: 'USD' }, savedEntry(2e6));
  assert.match(calc, /data-value-box-state="calculated"/);
  assert.match(calc, />Edit</);

  const none = panel({ status: 'none', verb: null, amount: null, currency: null }, null);
  assert.match(none, /No value yet/);
  assert.match(none, /Calculate/);
});

test('REQ-440 must-fail: a planted valueTotals.js that ignores the measured money lets the saved value win', async () => {
  const d = mkdtempSync(path.join(os.tmpdir(), 'req440m-'));
  const out = path.join(d, 'm.cjs');
  await build({
    stdin: { contents: "export { runOf } from '../backend/lib/valueTotals.js'; export { versionOf } from '../backend/lib/valueAnswers.js';", resolveDir: root, loader: 'js', sourcefile: 'm.js' },
    plugins: [{ name: 'plant', setup(pb) { pb.onLoad({ filter: /valueTotals\.js$/ }, (a) => {
      const src = readFileSync(a.path, 'utf8');
      const planted = src.replace('const money = measuredOf(measured);', 'const money = null;');
      assert.notEqual(planted, src, 'the plant must change the module');
      return { contents: planted, loader: 'js' };
    }); } }],
    bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'silent', loader: { '.json': 'json' },
  });
  const m = createRequire(import.meta.url)(out);
  rmSync(d, { recursive: true, force: true });
  const saved = m.versionOf({ version: 1, answers: JSON.stringify({ shape: 2, currency: 'USD', calculated: true, plan: { basis: 'use_case', table: 'main.s.cases', case_filter: null, groups: [{ g: 'a' }] } }),
    yearly: JSON.stringify(yearly(2e6)) });
  const r = m.runOf({ ids: [ID], saved: new Map([[ID, saved]]), estimates: {}, measured: { [ID]: { verb: 'REDUCE COST', entries: [{ kind: 'money', unit: 'USD', amount: 5e6 }] } }, noTable: new Set() });
  assert.notEqual(r.use_cases[ID].status, 'measured');
});
