// REQ-594i (decision 2A): the flat 20M per-use-case ceiling is replaced by a plausibility bound tied to the business size when it is known.
const test = require('node:test');
const assert = require('node:assert/strict');
const VR = require('../lib/valueReview');

const cases = [{ id: 'A', name: 'A', kind: 'GROW REVENUE', amount: 90e6 }, { id: 'B', name: 'B', kind: 'REDUCE COST', amount: 5e6 }];

test('T-594-i-04: with no revenue known a use case keeps its real amount and the review says it is unchecked', async () => {
  const review = await VR.reviewRun({ businessName: 'Example Co', revenue: null, useCases: cases, ask: async () => null });
  assert.equal(review.counted.A, 90e6, 'no flat ceiling');
  assert.equal(review.counted.B, 5e6);
  assert.equal(review.bound, null, 'no bound without a business size');
  assert.equal(review.plausibility, 'unchecked');
});

test('T-594-i-05: the flat ceiling constant is gone', () => {
  assert.equal(VR.CASE_CEILING, undefined);
});

test('T-594-i-06: with revenue known the bound is tied to it and named in the reply', async () => {
  const review = await VR.reviewRun({ businessName: 'Example Co', revenue: 1e9, useCases: cases, ask: async () => null });
  assert.deepEqual(review.bound, { basis: 'revenue', revenue: 1e9, amount: 1e9 * VR.RUN_SHARE });
  assert.equal(review.plausibility, 'within');
  assert.ok(review.counted_total <= 1e9 * VR.RUN_SHARE + 1);
  const over = await VR.reviewRun({ businessName: 'Example Co', revenue: 1e8, useCases: cases, ask: async () => null });
  assert.equal(over.plausibility, 'scaled', 'a run above the bound is scaled and says so');
});

// RC11K-K03-03: two use cases the business cap cuts down must not both read the cap: the likely value keeps its place inside the range.
test('RC11K-K03-03: use cases above the business cap keep distinct likely values, scaled with their range', () => {
  const reply = (typical) => ({ choices: [{ message: { content: JSON.stringify({ low: 100000, high: 5000000, typical, business_revenue_estimate: 36e6, reason: 'r' }) } }] });
  const range = { low: 100000, high: 20e6 };
  const [a, b] = [1000000, 2000000].map((t) => VR.anchorFrom(reply(t), range));
  assert.equal(a.high, 360000);
  assert.ok(a.typical < b.typical, `${a.typical} vs ${b.typical}`);
  assert.ok(b.typical <= b.high && a.typical >= a.low);
});
