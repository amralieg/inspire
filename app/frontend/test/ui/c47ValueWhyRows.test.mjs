// C47-CUJ-B-BUG-02 (D-C47-06, REQ-448, REQ-454, REQ-480): the run header's "Why?" table must add up to the header total and never show a
// bare $0 for provisional estimates that exist. Live walk: "Provisional estimate (USD) $0" while 3 provisional estimates were on the rows,
// counted once (shared) or outside the usual range, and so not counted; the rows on the page summed to more than the header.
import test from 'node:test';
import assert from 'node:assert/strict';
import { whyRows } from '../../src/lib/valueLabels.js';

const sum = (rows, cur) => Math.round(rows.filter((r) => r.currency === cur && r.kind !== 'total').reduce((s, r) => s + r.amount, 0) * 100) / 100;
const totalOf = (rows, cur) => rows.find((r) => r.currency === cur && r.kind === 'total').amount;
const LIVE = { totals: [{ currency: 'USD', amount: 8000000, calculated: 8000000, estimated: 0 }],
  not_counted: [{ currency: 'USD', status: 'estimated', reason: 'outside', amount: 17000, n: 2 }, { currency: 'USD', status: 'estimated', reason: 'shared', amount: 200000, n: 1 }, { currency: 'USD', status: 'calculated', reason: 'shared', amount: 1200000, n: 2 }] };

test('C47-CUJ-B-BUG-02: provisional values all left out: the provisional row names their sum, one row per reason takes them out, rows add up', () => {
  const rows = whyRows(LIVE.totals, LIVE.not_counted);
  assert.deepEqual(rows.map((r) => [r.kind, r.amount, r.n]), [
    ['calculated', 9200000, undefined], ['estimated', 217000, undefined], ['outside', -17000, 2], ['shared', -1400000, 3], ['total', 8000000, undefined]]);
  assert.equal(sum(rows, 'USD'), totalOf(rows, 'USD'));
});

test('C47-CUJ-B-BUG-02: an older server (excluded only) still gets the outside-range row', () => {
  const rows = whyRows([{ currency: 'USD', amount: 18300, calculated: 18300, estimated: 0 }], undefined, [{ currency: 'USD', amount: 9900, n: 7 }]);
  assert.deepEqual(rows.map((r) => [r.kind, r.amount]), [['calculated', 18300], ['estimated', 9900], ['outside', -9900], ['total', 18300]]);
});

test('C47-CUJ-B-BUG-02: a currency whose only values are not counted still gets its rows (total 0, provisional non-zero)', () => {
  const rows = whyRows([{ currency: 'USD', amount: 500000, calculated: 500000, estimated: 0 }], [{ currency: 'AED', status: 'estimated', reason: 'outside', amount: 40000, n: 2 }]);
  assert.deepEqual(rows.filter((r) => r.currency === 'AED').map((r) => [r.kind, r.amount]), [['estimated', 40000], ['outside', -40000], ['total', 0]]);
});

test('C47-CUJ-B-BUG-02 must-keep: nothing left out: the rows are the totals as sent, no reason row', () => {
  const rows = whyRows([{ currency: 'USD', amount: 750000, calculated: 500000, estimated: 250000 }, { currency: 'EUR', amount: 500000, estimated: 500000 }], []);
  assert.deepEqual(rows.map((r) => [r.currency, r.kind, r.amount]), [['USD', 'calculated', 500000], ['USD', 'estimated', 250000], ['USD', 'total', 750000], ['EUR', 'estimated', 500000], ['EUR', 'total', 500000]]);
});

test('C47-CUJ-B-BUG-02 must-fail: the rows as the header built them before (totals as sent) show $0 provisional and do not add up to the rows', () => {
  // ffd03fb1 RunHeader.jsx: [calculated, estimated, total] straight from run.totals; nothing said what was left out.
  const before = (totals) => totals.flatMap((t) => [['calculated', t.calculated], ['estimated', t.estimated], ['total', t.amount]].map(([kind, amount]) => ({ kind, currency: t.currency, amount })));
  const old = before(LIVE.totals);
  assert.equal(old.find((r) => r.kind === 'estimated').amount, 0, 'planted: the old table shows Provisional $0');
  const shown = 9200000 + 217000; // the amounts on the rows
  assert.notEqual(old.filter((r) => r.kind !== 'total').reduce((s, r) => s + r.amount, 0), shown, 'planted: the old rows do not match the rows on the page');
  const now = whyRows(LIVE.totals, LIVE.not_counted);
  assert.equal(now.filter((r) => ['calculated', 'estimated', 'measured'].includes(r.kind)).reduce((s, r) => s + r.amount, 0), shown);
});
