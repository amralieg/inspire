// REQ-782 / REQ-UPG-01 (wz3): the adjustment rows helper, and the rows surviving a reopen and a re-plan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { addAdjustment, setAdjustment, removeAdjustment, MAX_ADJUSTMENTS } from '../src/lib/valueAdjustments.js';
import { adjustmentLine } from '../src/lib/valueStory.js';
import { initialAnswers, carryAnswers, adjustmentsFor, bodyOf, moneyText } from '../src/lib/valueWizard.js';

const PLAN = { grouping: 'g', drivers: [{ id: 'cost_cut', label: 'Fees', on: true, asks: [{ id: 'cut_pct', label: 'Cut', kind: 'pct', source: 'estimate', default: 10 }] }] };
const PLAN2 = { grouping: 'h', drivers: [{ id: 'other', label: 'Other', on: true, asks: [] }] };
const SAVED = { shape: 2, currency: 'AED', attribution_pct: 60, drivers: { cost_cut: { on: true, inputs: { cut_pct: 12 } } } };
const ROW = { id: 'adj_1', name: 'Lost contract', how: 'amt', dir: 'down', value: 5000, to: 'cost_cut', why: 'ends in June' };

test('WZ3-A add: defaults, no reused id, capped at 20', () => {
  assert.deepEqual(addAdjustment([]), [{ id: 'adj_1', name: '', how: 'pct', dir: 'up', value: 0, to: 'total', why: '' }]);
  let r = addAdjustment(addAdjustment([]));
  r = addAdjustment(removeAdjustment(r, 'adj_1'));
  assert.deepEqual(r.map((x) => x.id), ['adj_2', 'adj_3']);
  let full = [];
  for (let i = 0; i < MAX_ADJUSTMENTS; i += 1) full = addAdjustment(full);
  assert.equal(full.length, 20);
  assert.equal(addAdjustment(full), full);
});

test('WZ3-B set and remove never mutate', () => {
  const rows = addAdjustment([]);
  const copy = JSON.parse(JSON.stringify(rows));
  const next = setAdjustment(rows, 'adj_1', { how: 'amt' });
  assert.notEqual(next, rows);
  assert.equal(next[0].how, 'amt');
  assert.deepEqual(rows, copy);
  assert.deepEqual(removeAdjustment(next, 'adj_1'), []);
  assert.deepEqual(next.length, 1);
});

test('WZ3-C text', () => {
  assert.equal(adjustmentLine({ name: ' New branch network ', how: 'pct', dir: 'up', value: 10 }, 'USD'), '+10% New branch network');
  assert.equal(adjustmentLine({ name: 'X', how: 'pct', dir: 'down', value: 10 }, 'USD'), '\u221210% X');
  assert.equal(adjustmentLine({ name: 'Lost contract', how: 'amt', dir: 'down', value: 5000 }, 'USD'), `\u2212${moneyText('USD', 5000)} Lost contract`);
});

test('WZ3-D reopen keeps rows and they reach the preview', () => {
  const a = initialAnswers(PLAN, { ...SAVED, adjustments: [ROW] });
  assert.deepEqual(a.adjustments, [ROW]);
  assert.deepEqual(bodyOf(PLAN, a).answers.adjustments, [ROW]);
});

test('WZ3-E old answers stay as they were (captured before the edit)', () => {
  const BEFORE = { shape: 2, currency: 'AED', attribution_pct: 60, grouping: 'g', excluded_groups: [], drivers: { cost_cut: { on: true, inputs: { cut_pct: 12 } } }, economics: { ramp_pct: [40, 80, 100] }, calculated: false };
  assert.deepEqual(initialAnswers(PLAN, SAVED), BEFORE);
  assert.deepEqual(initialAnswers(PLAN, { ...SAVED, adjustments: [] }), BEFORE);
  assert.equal('adjustments' in initialAnswers(PLAN, SAVED), false);
});

test('WZ3-F adjustmentsFor defaults and limits', () => {
  assert.equal(adjustmentsFor(PLAN, [{ id: 'a', to: 'gone_driver' }])[0].to, 'gone_driver'); // kept as saved: the server names it
  assert.deepEqual(adjustmentsFor(PLAN, [{ name: 'x' }]), [{ id: 'adj_1', name: 'x', how: 'pct', dir: 'up', value: 0, to: 'total', why: '' }]);
  assert.deepEqual(adjustmentsFor(PLAN, 'junk'), []);
  assert.deepEqual(adjustmentsFor(PLAN, [null, 3]), []);
  assert.equal(adjustmentsFor(PLAN, Array.from({ length: 25 }, (_, i) => ({ id: `adj_${i + 1}` }))).length, 20);
  assert.equal(adjustmentsFor(PLAN, [{ name: 'n'.repeat(100), why: 'w'.repeat(300) }])[0].name.length, 80);
  assert.equal(adjustmentsFor(PLAN, [{ why: 'w'.repeat(300) }])[0].why.length, 200);
  assert.equal(adjustmentsFor(PLAN, [{ value: -3 }])[0].value, 0);
  assert.equal(adjustmentsFor(PLAN, [{ value: 'x' }])[0].value, 0);
  assert.equal(adjustmentsFor(PLAN, [{ how: 'mult', dir: 'sideways' }])[0].how, 'pct');
  assert.equal(adjustmentsFor(PLAN, [{ how: 'mult', dir: 'sideways' }])[0].dir, 'up');
  assert.equal(adjustmentsFor(PLAN, [{ to: 'cost_cut' }])[0].to, 'cost_cut');
});

test('WZ3-G re-plan keeps rows', () => {
  const prev = initialAnswers(PLAN, { ...SAVED, adjustments: [ROW] });
  const c = carryAnswers(PLAN2, prev);
  assert.equal(c.adjustments.length, 1);
  assert.equal(c.adjustments[0].to, 'cost_cut'); // not in PLAN2, kept as saved
  assert.equal(c.adjustments[0].name, 'Lost contract');
  assert.equal('adjustments' in carryAnswers(PLAN2, initialAnswers(PLAN, SAVED)), false);
});
