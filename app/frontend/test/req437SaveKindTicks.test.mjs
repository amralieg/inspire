// REQ-437: the Save step lists every kind of value with a tick to include or leave it out. Renders the real StepSave and calls the toggle the dialog uses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'req437-'));
const outfile = path.join(dir, 'bundle.cjs');
await build({
  stdin: { contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as StepSave } from './src/components/valueWizard/StepSave.jsx'; export * as W from './src/lib/valueWizard.js';`, resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const b = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });
const plan = { drivers: [{ id: 'cost_saving', label: 'Cost saved', verb: 'Save' }, { id: 'revenue_gain', label: 'Revenue gained', verb: 'Earn' }, { id: 'risk_avoided', label: 'Risk avoided', verb: 'Avoid' }] };
const answers = { drivers: { cost_saving: { on: true }, revenue_gain: { on: false }, risk_avoided: { on: true } } };
const yearly = { verb: 'Save', total: { unit: 'USD', amount: 100 }, parts: [] };
const html = (extra = {}) => b.renderToStaticMarkup(b.createElement(b.StepSave, { useCase: 'x', plan, answers, yearly, calculated: false, accepted: false, onAccepted() {}, include: true, onInclude() {}, onToggleKind() {}, ...extra }));

test('REQ-437: every kind has an include tick on the Save step, ticked for the ones in the estimate and clear for the one left out', () => {
  const h = html();
  assert.equal((h.match(/data-kind-include=/g) || []).length, 3);
  assert.match(h, /data-kind-include="revenue_gain"(?![^>]*checked)/);
  assert.match(h, /data-kind-include="cost_saving"[^>]*checked/);
  assert.match(h, /left out/);
});
test('REQ-437: the tick flips a kind through the same toggle the dialog calls', () => {
  const next = b.W.toggleKind(answers, 'revenue_gain');
  assert.equal(next.drivers.revenue_gain.on, true);
  assert.equal(answers.drivers.revenue_gain.on, false);
  assert.equal(b.W.toggleKind(next, 'revenue_gain').drivers.revenue_gain.on, false);
});
test('REQ-437 must-keep: after the save the list shows only the kinds in the value, with no ticks', () => {
  const h = html({ saved: true });
  assert.doesNotMatch(h, /data-kind-include/);
  assert.doesNotMatch(h, /Revenue gained/);
});
