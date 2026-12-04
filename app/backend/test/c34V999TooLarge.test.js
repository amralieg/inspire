// RC7W-W9-03 (REQ-654, REQ-UPG-01): an old saved value whose part is ~1e15 (the row read $999T+) loads without error, flagged too_large,
// and no reader counts it; a normal saved value is untouched.
const test = require('node:test');
const assert = require('node:assert/strict');
const VA = require('../lib/valueAnswers');
const VT = require('../lib/valueTotals');
const VP = require('../lib/valuePlausibility');

const row = (yearly) => ({ use_case_id: 'AI01-UC01', version: '2', answers: JSON.stringify({ shape: 2, calculated: true, currency: 'USD' }), yearly: JSON.stringify(yearly), saved_at: '2026-11-20', saved_by: 'a@b.c', note: '' });
const yearly = (partAmount, total = 2320000) => ({ verb: 'GROW REVENUE', currency: 'USD', calculated: true, total: { unit: 'USD', amount: total },
  parts: [{ id: 'a', label: 'Local pricing', amount: partAmount }, { id: 'b', label: 'Other', amount: 1000 }] });

test('a saved value with a ~1e15 part loads, flagged too_large, with its amounts kept', () => {
  const v = VA.versionOf(row(yearly(1e15)));
  assert.equal(v.yearly.too_large, true);
  assert.equal(v.yearly.total.amount, 2320000);
});

test('a saved value with a ~1e15 total loads flagged, in any currency of the cap', () => {
  assert.equal(VA.versionOf(row(yearly(1000, 1e15))).yearly.too_large, true);
  assert.equal(VP.tooLarge({ currency: 'EUR', total: { unit: 'EUR', amount: 5e9 }, parts: [] }), false);
});

test('a normal saved value is not flagged', () => {
  assert.equal(VA.versionOf(row(yearly(2000000))).yearly.too_large, undefined);
});

test('the totals read counts a too_large saved value as not estimated, never its amount', () => {
  const saved = VA.versionOf(row(yearly(1e15)));
  const e = VT.useCaseOf({ id: 'AI01-UC01', saved });
  assert.equal(e.status, 'not_estimated');
  assert.equal(e.amount, null);
});
