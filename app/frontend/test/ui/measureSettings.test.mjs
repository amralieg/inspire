// REQ-457: the MVP measure settings (money, target KPI, hold back) move between the build spec and the saved answers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MEASURE_FIELDS, measureAnswersOf, measureOfSaved, measureRows, specSeededFromSaved, specWithMeasure } from '../../src/lib/measureSettings.js';
import { defaultSpecFromUseCase } from '../../src/lib/implementWizard.js';

const base = defaultSpecFromUseCase({}, { warehouseId: 'wh', inspireDatabase: 'cat.sch', sessionId: 1 });
const money = { rule: 'gains', sign: { column: 'delta' }, currency: 'per_currency', value: { method: 'column', column: 'amount' } };
const spec = { ...base, money, kpi: { target: 'Churn rate' }, holdout: { enabled: true, share: 0.1 } };

test('1: the measure fields are money, kpi, holdout', () => assert.deepEqual(MEASURE_FIELDS, ['money', 'kpi', 'holdout']));
test('2: the spec becomes saved answers', () => {
  assert.deepEqual(measureAnswersOf(spec), { money, kpi: { name: 'Churn rate' }, holdout: { enabled: true, share: 0.1 } });
  assert.deepEqual(measureAnswersOf(base), {});
});
test('3: saved answers become the spec, and the round trip is exact', () => {
  const back = specWithMeasure(base, measureAnswersOf(spec));
  assert.deepEqual({ money: back.money, kpi: back.kpi, holdout: back.holdout }, { money, kpi: { target: 'Churn rate' }, holdout: { enabled: true, share: 0.1 } });
  assert.deepEqual(specWithMeasure(spec, {}), spec, 'absent answers leave the spec as it is');
});
test('4: one row per setting, in order; no method, movement or sign row (REQ-473)', () => {
  assert.deepEqual(measureRows(spec).map((r) => r.id), ['currency', 'window', 'off', 'kpi', 'holdout']);
  assert.ok(!measureRows({ ...spec, money: { ...money, rule: 'gains' } }).some((r) => r.id === 'sign'));
  assert.ok(measureRows(spec).every((r) => r.label && typeof r.summary === 'string'));
});
test('5: the carry-through keeps only the measure fields', () => {
  assert.deepEqual(measureOfSaved({ shape: 2, drivers: {}, money, holdout: { enabled: false, share: 0.1 } }), { money, holdout: { enabled: false, share: 0.1 } });
  assert.deepEqual(measureOfSaved(null), {});
});

// REQ-UPG-01 (upg8): every new spec carries the default hold back (10%), so the saved answers' hold back never seeded the build spec and the rows read the default.
test('6: saved answers seed money, KPI and hold back into a new spec that carries only the default hold back', () => {
  const saved = { money: { currency: 'per_currency', value: { method: 'fixed', amount: 1250, currency: 'USD' } }, kpi: { name: 'revenue' }, holdout: { enabled: true, share: 0.15 } };
  assert.deepEqual(base.holdout, { enabled: true, share: 0.1 }, 'a new spec carries the default hold back');
  const seeded = specSeededFromSaved(base, saved, null);
  assert.deepEqual(seeded.money, saved.money);
  assert.deepEqual(seeded.holdout, { enabled: true, share: 0.15 });
  const rows = Object.fromEntries(measureRows(seeded).map((r) => [r.id, r.summary]));
  assert.equal(rows.kpi, 'revenue');
  assert.equal(rows.holdout, 'Yes, 15% kept aside');
  assert.equal(measureRows(base).find((r) => r.id === 'holdout').summary, 'Yes, 10% kept aside');
});
test('7: a hold back the person already changed is kept; no saved answers take the default money rule', () => {
  const own = { ...base, holdout: { enabled: true, share: 0.2 } };
  assert.deepEqual(specSeededFromSaved(own, { holdout: { enabled: true, share: 0.15 } }, money).holdout, { enabled: true, share: 0.2 });
  assert.deepEqual(specSeededFromSaved(base, null, money).money, money);
  assert.deepEqual(specSeededFromSaved(base, null, money).holdout, { enabled: true, share: 0.1 });
});
