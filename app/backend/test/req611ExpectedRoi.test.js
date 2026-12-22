const test = require('node:test');
const assert = require('node:assert/strict');
const VT = require('../lib/valueTotals');

const saved = (amount, economics) => ({ answers: { shape: 2, calculated: true, plan: { use_case_id: 'x' }, ...(economics ? { economics } : {}) }, yearly: { calculated: true, currency: 'USD', total: { unit: 'USD', amount }, verb: 'saves' } });

test('REQ-611 expected ROI: 3-year, meets-bar use cases only, exclusions named', () => {
  const useCases = {
    a: { status: 'calculated', verb: 'saves', amount: 1000, currency: 'USD', economics: { build_cost: 500, run_cost_per_year: 100, ramp_pct: [100, 100, 100] } },
    b: { status: 'calculated', verb: 'saves', amount: 9000, currency: 'USD', economics: { build_cost: 10, run_cost_per_year: 0 }, below_bar: true },
    c: { status: 'calculated', verb: 'saves', amount: 400, currency: 'USD' },
  };
  const roi = VT.summarize(useCases).expected_roi;
  assert.equal(roi.years, 3);
  assert.equal(roi.roi_3y, 2.75);
  assert.deepEqual(roi.excluded, [{ id: 'b', reason: 'below_bar' }]);
  assert.deepEqual(roi.no_cost, ['c']);
});

test('REQ-611 expected ROI says so when no use case has a cost', () => {
  const roi = VT.summarize({ a: { status: 'calculated', verb: 'saves', amount: 10, currency: 'USD' } }).expected_roi;
  assert.equal(roi.roi_3y, null);
  assert.match(roi.note, /No cost/);
});

test('REQ-611 runOf carries economics and marks below-bar ids', () => {
  const run = VT.runOf({ ids: ['u1'], saved: new Map([['u1', saved(1000, { build_cost: 100, run_cost_per_year: 0 })]]), estimates: {}, noTable: new Set(), belowBar: new Set(['u1']) });
  assert.equal(run.use_cases.u1.below_bar, true);
  assert.deepEqual(run.run.expected_roi.excluded, [{ id: 'u1', reason: 'below_bar' }]);
  assert.ok(VT.tablesSql('t', "'s'").includes('elite_status'));
});
