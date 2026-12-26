// REQ-782 (c139g17): a "Your adjustments" (customer factors) step before the value is finalised: a name, a value, additive (amount) or multiplier (percent), up or down.
// Runs the real adjustmentsFor(); must-fail cases run planted mutations of valueWizard.js, and of the step order, through the same predicates.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const REAL = new URL('../src/lib/valueWizard.js', import.meta.url);
const SRC = fs.readFileSync(REAL, 'utf8');
const DIALOG = fs.readFileSync(new URL('../src/components/CalculateValueDialog.jsx', import.meta.url), 'utf8');

async function load(src, tag) {
  if (src === SRC) return import(REAL.href);
  const copy = new URL(`../src/lib/_c139g17_${tag}.js`, import.meta.url);
  fs.writeFileSync(copy, src);
  try { return await import(copy.href); } finally { fs.unlinkSync(copy); }
}
const PLAN = { drivers: [] };
const defaulted = (mod) => {
  const rows = mod.adjustmentsFor(PLAN, [{ name: 'Contract', how: 'amt', dir: 'down', value: 5000, to: 'total' }, { how: 'weird', dir: 'sideways', value: -3 }, null]);
  const many = mod.adjustmentsFor(PLAN, Array.from({ length: 30 }, () => ({ name: 'x', value: 1 })));
  return JSON.stringify(rows.map((r) => [r.id, r.name, r.how, r.dir, r.value])) === JSON.stringify([['adj_1', 'Contract', 'amt', 'down', 5000], ['adj_2', '', 'pct', 'up', 0]])
    && many.length === 20 && Array.isArray(mod.adjustmentsFor(PLAN, 'nope')) && mod.adjustmentsFor(PLAN, 'nope').length === 0;
};
// the step sits before Timing and costs and Check and save
const stepOrderOk = (src) => { const m = src.match(/const STEPS = \[([^\]]*)\]/); const s = m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : []; return s.indexOf('Your own items') > -1 && s.indexOf('Your own items') < s.indexOf('Timing and costs') && s.indexOf('Timing and costs') < s.indexOf('Check and save'); };

test('REQ-782 must-keep: a user-added row keeps name, value, amount-or-percent and up-or-down; a bad row is defaulted; the step precedes the final check', async () => {
  assert.equal(defaulted(await load(SRC, 'real')), true);
  assert.equal(stepOrderOk(DIALOG), true);
  assert.match(DIALOG, /page === 'adjustments' && <StepAdjustments/);
});

test('REQ-782 must-fail: dropping the 20-row cap, the how/dir defaults or the value floor is caught', async () => {
  for (const [old, next, tag] of [
    ['.slice(0, 20)', '', 'cap'],
    ["how: r.how === 'amt' ? 'amt' : 'pct'", 'how: r.how', 'how'],
    ["dir: r.dir === 'down' ? 'down' : 'up'", 'dir: r.dir', 'dir'],
    ['Number.isFinite(r.value) && r.value >= 0 ? r.value : 0', 'r.value', 'floor'],
  ]) {
    const mutant = SRC.replace(old, next);
    assert.notEqual(mutant, SRC, tag);
    assert.equal(defaulted(await load(mutant, tag)), false, tag);
  }
});

test('REQ-782 must-fail: the adjustments step moved after Check and save is caught', () => {
  const moved = DIALOG.replace("'Your own items', 'Timing and costs', 'Check and save'", "'Timing and costs', 'Check and save', 'Your own items'");
  assert.notEqual(moved, DIALOG);
  assert.equal(stepOrderOk(moved), false);
});
