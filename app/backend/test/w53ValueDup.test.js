const test = require('node:test');
const assert = require('node:assert/strict');
const VT = require('../lib/valueTotals');

// REQ-594j (W53): two use cases with the identical estimated amount and no calculation are one shared default, not two estimates.
const IDS = ['AI01-UC03', 'AI01-UC04'];
const savedOf = (id) => ({
  answers: { shape: 2, currency: 'USD', calculated: false, plan: { basis: 'use_case', use_case_id: id } },
  yearly: { verb: 'GROW REVENUE', total: { unit: 'USD', amount: 1578481.72 }, parts: [{ id: 'p', verb: 'GROW REVENUE', amount: 1578481.72 }] },
});
const runWith = (ids) => VT.runOf({ ids, saved: new Map(ids.map((id) => [id, savedOf(id)])), estimates: {}, noTable: new Set(), tables: {} });

test('two uncalculated estimates with the same amount read as not calculated yet', () => {
  const got = runWith(IDS);
  for (const id of IDS) assert.equal(got.use_cases[id].status, 'not_estimated', JSON.stringify(got.use_cases[id]));
  assert.equal(got.run.n_estimated, 0);
});

test('a single estimate of its own stays estimated', () => {
  assert.equal(runWith([IDS[0]]).use_cases[IDS[0]].status, 'estimated');
});
