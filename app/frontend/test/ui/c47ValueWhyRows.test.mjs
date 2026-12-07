// C47-CUJ-B-BUG-02 (D-C47-06, REQ-448, REQ-454): the run header's "Why?" table must add up to the header total and never show a
// bare $0 for provisional estimates that exist. Live walk: "Provisional estimate (USD) $0" while 7 provisional estimates existed,
// all outside the usual range and so not counted (REQ-448); the rows on the page summed to more than the header.
import test from 'node:test';
import assert from 'node:assert/strict';
import { whyRows } from '../../src/lib/valueLabels.js';

const sum = (rows, cur) => Math.round(rows.filter((r) => r.currency === cur && r.kind !== 'total').reduce((s, r) => s + r.amount, 0) * 100) / 100;
const totalOf = (rows, cur) => rows.find((r) => r.currency === cur && r.kind === 'total').amount;

test('C47-CUJ-B-BUG-02: every provisional estimate outside the range: the provisional row names their sum, a row takes it out, rows add up', () => {
  const rows = whyRows([{ currency: 'USD', amount: 18300, calculated: 18300, estimated: 0 }], [{ currency: 'USD', amount: 9900, n: 7 }]);
  const prov = rows.find((r) => r.kind === 'estimated');
  assert.equal(prov.amount, 9900, 'the provisional row shows the 7 estimates, not $0');
  const out = rows.find((r) => r.kind === 'excluded');
  assert.deepEqual([out.amount, out.n], [-9900, 7]);
  assert.equal(sum(rows, 'USD'), totalOf(rows, 'USD'));
  assert.equal(totalOf(rows, 'USD'), 18300);
});

test('C47-CUJ-B-BUG-02: a currency whose only values are not counted still gets its rows (total 0, provisional non-zero)', () => {
  const rows = whyRows([{ currency: 'USD', amount: 500000, calculated: 500000, estimated: 0 }], [{ currency: 'AED', amount: 40000, n: 2 }]);
  const aed = rows.filter((r) => r.currency === 'AED');
  assert.deepEqual(aed.map((r) => [r.kind, r.amount]), [['estimated', 40000], ['excluded', -40000], ['total', 0]]);
});

test('C47-CUJ-B-BUG-02 must-keep: nothing left out: the rows are the totals as sent, no not-counted row', () => {
  const rows = whyRows([{ currency: 'USD', amount: 750000, calculated: 500000, estimated: 250000 }], []);
  assert.deepEqual(rows.map((r) => [r.kind, r.amount]), [['calculated', 500000], ['estimated', 250000], ['total', 750000]]);
});

test('C47-CUJ-B-BUG-02 must-fail: the rows as the header built them before (totals as sent) show $0 provisional and do not account for the 7', () => {
  // ffd03fb1 RunHeader.jsx: [calculated, estimated, total] straight from run.totals, run.excluded ignored.
  const before = (totals) => totals.flatMap((t) => [['calculated', t.calculated], ['estimated', t.estimated], ['total', t.amount]].map(([kind, amount]) => ({ kind, currency: t.currency, amount })));
  const old = before([{ currency: 'USD', amount: 18300, calculated: 18300, estimated: 0 }]);
  assert.equal(old.find((r) => r.kind === 'estimated').amount, 0, 'planted: the old table shows Provisional $0');
  assert.equal(old.some((r) => r.kind === 'excluded'), false, 'planted: the old table has no not-counted row');
  const now = whyRows([{ currency: 'USD', amount: 18300, calculated: 18300, estimated: 0 }], [{ currency: 'USD', amount: 9900, n: 7 }]);
  assert.notDeepEqual(now, old);
});
