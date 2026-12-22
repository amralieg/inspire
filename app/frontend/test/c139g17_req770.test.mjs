// REQ-770 (c139g17): the running value box adds each finished row; the value Edit button wears the use-case-name Edit style; Edit offers Keep / Let me add manually / Recalculate.
// Runs the real runProgress(); must-fail cases run planted mutations of valueBulk.js and of the two components through the same predicates.
// The AI-grounded formula part of the ask is proven by the agent value-plan py tests, not here.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const REAL = new URL('../src/lib/valueBulk.js', import.meta.url);
const SRC = fs.readFileSync(REAL, 'utf8');
const read = (p) => fs.readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');

async function load(src, tag) {
  if (src === SRC) return import(REAL.href);
  const copy = new URL(`../src/lib/_c139g17_${tag}.js`, import.meta.url);
  fs.writeFileSync(copy, src);
  try { return await import(copy.href); } finally { fs.unlinkSync(copy); }
}
const ROWS = [
  { state: 'done', yearly: { total: { amount: 1500000, unit: 'USD' } } },
  { state: 'done', yearly: { total: { amount: 500000, unit: 'USD' } } },
  { state: 'done', yearly: { total: { amount: 100, unit: 'EUR' } } },
  { state: 'working', yearly: { total: { amount: 9000000, unit: 'USD' } } },
  { state: 'failed', yearly: { total: { amount: 9000000, unit: 'USD' } } },
];
const accumulates = (mod) => {
  const p = mod.runProgress(ROWS);
  const usd = p.totals.find((t) => t.unit === 'USD');
  const eur = p.totals.find((t) => t.unit === 'EUR');
  return p.done === 3 && p.total === 5 && usd?.amount === 2000000 && eur?.amount === 100 && p.totals.length === 2;
};
const editLooksLikeName = () => /import \{ EDIT_BTN \} from '\.\/UseCaseNameEditor'/.test(read('components/ValueBox.jsx')) && true;
const styleOk = (box, name) => /import \{ EDIT_BTN \} from '\.\/UseCaseNameEditor'/.test(box) && /\$\{EDIT_BTN\}/.test(box) && /\$\{EDIT_BTN\}/.test(name) && /export const EDIT_BTN = /.test(name);
const threeChoices = (panel) => ['Keep this number', 'Let me add manually', 'Recalculate'].every((l) => panel.includes(l));

test('REQ-770 must-keep: the box adds finished rows per currency, ignoring rows still working or failed', async () => {
  assert.equal(accumulates(await load(SRC, 'real')), true);
  assert.ok(editLooksLikeName());
  assert.equal(styleOk(read('components/ValueBox.jsx'), read('components/UseCaseNameEditor.jsx')), true);
  assert.equal(threeChoices(read('components/ValueEditPanel.jsx')), true);
});

test('REQ-770 must-fail: a box that adds unfinished rows or mixes currencies is caught', async () => {
  const counts = SRC.replace("r.state === 'done' && Number.isFinite(Number(r.yearly?.total?.amount))", 'Number.isFinite(Number(r.yearly?.total?.amount))');
  assert.notEqual(counts, SRC);
  assert.equal(accumulates(await load(counts, 'counts')), false);
  const mixed = SRC.replace(/sums\[r\.yearly\.total\.unit \|\| 'USD'\] = \(sums\[r\.yearly\.total\.unit \|\| 'USD'\] \|\| 0\)/, "sums['USD'] = (sums['USD'] || 0)");
  assert.notEqual(mixed, SRC);
  assert.equal(accumulates(await load(mixed, 'mixed')), false);
});

test('REQ-770 must-fail: an Edit button with its own style, or a panel missing a choice, is caught', () => {
  const box = read('components/ValueBox.jsx');
  const name = read('components/UseCaseNameEditor.jsx');
  const own = box.replace('${EDIT_BTN}', 'btn-huge');
  assert.notEqual(own, box);
  assert.equal(styleOk(own, name), false);
  const panel = read('components/ValueEditPanel.jsx');
  for (const label of ['Keep this number', 'Let me add manually', 'Recalculate']) {
    const cut = panel.replaceAll(label, 'x');
    assert.notEqual(cut, panel);
    assert.equal(threeChoices(cut), false, label);
  }
});
