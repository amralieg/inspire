// C47-CUJ-B-BUG-02 (D-C47-06, REQ-448, REQ-454, REQ-480): the run value names every amount the rows show but the total does not count,
// so the run header can reconcile the rows with the total and never shows a bare $0 for provisional values that exist.
// Live walk: header "Provisional estimate (USD) $0" while 3 provisional estimates ($217K) were on the rows, all counted once or out of range.
const test = require('node:test');
const assert = require('node:assert/strict');
const VT = require('../lib/valueTotals');
const VA = require('../lib/valueAnswers');

const entry = (table, amount, { filter = null, calculated = false } = {}) => VA.versionOf({
  version: 1,
  answers: JSON.stringify({ shape: 2, currency: 'USD', attribution_pct: 100, calculated, plan: { basis: 'use_case', table, case_filter: filter, groups: [{ g: 'a' }] } }),
  yearly: JSON.stringify({ verb: 'AVOID RISK', currency: 'USD', calculated, estimated: !calculated, total: { unit: 'USD', amount }, parts: [{ id: 'risk_avoided', label: 'Risk avoided', verb: 'AVOID RISK', amount }] }),
});
const saved = () => new Map(Object.entries({
  'N04-U02': entry('main.s.accounts', 10000000, { calculated: true }), // counted
  'N04-U03': entry('`MAIN`.`s`.`Accounts`', 10000000), // provisional, same pool: counted once (shared)
  'N01-U01': entry('main.s.loans', 50000), // provisional under $100K: outside, not counted
}));
const run = (s, review = null) => VT.runOf({ ids: [...s.keys()], saved: s, estimates: {}, measured: {}, noTable: new Set(), review });
const raw = (got) => Object.values(got.use_cases).filter((u) => ['calculated', 'estimated', 'measured'].includes(u.status)).reduce((a, u) => a + u.amount, 0);

test('C47-CUJ-B-BUG-02: not_counted names the shared and the out-of-range provisional amounts', () => {
  const got = run(saved());
  assert.equal(got.run.totals[0].estimated, 0, 'planted: every provisional value is left out, so the counted provisional sum is 0');
  assert.deepEqual(got.run.not_counted, [
    { currency: 'USD', status: 'estimated', reason: 'outside', amount: 50000, n: 1 },
    { currency: 'USD', status: 'estimated', reason: 'shared', amount: 10000000, n: 1 },
  ]);
});

test('C47-CUJ-B-BUG-02: total + not counted = the sum of the amounts the rows show (shared, outside and review scale)', () => {
  for (const review of [null, { ai_checked: true, reason: '', scales: { 'N04-U02': 0.5 } }]) {
    const got = run(saved(), review);
    const left = got.run.not_counted.filter((r) => r.currency === 'USD').reduce((a, r) => a + r.amount, 0);
    assert.equal(Math.round((got.run.totals[0].amount + left) * 100) / 100, raw(got), JSON.stringify(got.run.not_counted));
  }
});

test('C47-CUJ-B-BUG-02 must-keep: nothing left out: not_counted is empty and runValueOf carries it', () => {
  const s = new Map([['N04-U02', entry('main.s.accounts', 10000000, { calculated: true })]]);
  const got = run(s);
  assert.deepEqual(got.run.not_counted, []);
  assert.deepEqual(VT.runValueOf(got.use_cases).not_counted, []);
});
