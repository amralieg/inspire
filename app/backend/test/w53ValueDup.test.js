const test = require('node:test');
const assert = require('node:assert/strict');
const VT = require('../lib/valueTotals');

// REQ-594j (W53): a saved plan applies only to the use case it was saved for; an id-less plan is no use case's own.
const savedOf = (id, amount = 1578481.72) => ({
  answers: { shape: 2, currency: 'USD', calculated: false, plan: id === null ? { basis: 'use_case' } : { basis: 'use_case', use_case_id: id } },
  yearly: { verb: 'GROW REVENUE', total: { unit: 'USD', amount }, parts: [{ id: 'p', verb: 'GROW REVENUE', amount }] },
});
const runWith = (ids, saves) => VT.runOf({ ids, saved: new Map(ids.map((id, i) => [id, saves[i]])), estimates: {}, noTable: new Set(), tables: {} });
const IDS = ['AI01-UC03', 'AI01-UC04'];

test('one id-less plan on two use cases is not counted as either one\'s estimate', () => {
  const got = runWith(IDS, [savedOf(null), savedOf(null)]);
  for (const id of IDS) assert.equal(got.use_cases[id].status, 'not_estimated', JSON.stringify(got.use_cases[id]));
});

test('two use cases with their own plans and equal amounts stay estimated', () => {
  const got = runWith(IDS, IDS.map((id) => savedOf(id)));
  for (const id of IDS) assert.equal(got.use_cases[id].status, 'estimated');
});
