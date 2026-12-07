// REQ-594m (owner decision): no revenue bound on values; the three disclaimers are one text in valueDisclaimer.json.
const test = require('node:test');
const assert = require('node:assert/strict');
const VR = require('../lib/valueReview');
const text = require('../lib/valueDisclaimer.json');

const cases = [{ id: 'A', name: 'A', kind: 'GROW REVENUE', amount: 90e6 }, { id: 'B', name: 'B', kind: 'REDUCE COST', amount: 5e6 }];

test('a run far above 10% of the revenue keeps every amount, with no bound or plausibility in the review', async () => {
  const review = await VR.reviewRun({ businessName: 'Example Co', revenue: 1e8, useCases: cases, ask: async () => null });
  assert.equal(review.counted_total, 95e6);
  assert.equal(review.bound, undefined);
  assert.equal(review.plausibility, undefined);
  assert.equal(VR.RUN_SHARE, undefined);
});

test('the run review prompt gives no revenue and sets no revenue bound', () => {
  const [system, user] = VR.runReviewMessages({ businessName: 'Example Co', revenue: 1e8, useCases: cases.map((c) => ({ ...c, currency: 'USD' })) });
  assert.doesNotMatch(system.content + user.content, /yearly revenue|size of the business|percent of it/i);
});

test('the shared text holds the three disclaimers: estimate, overlap, already realised', () => {
  assert.match(text.full, /not a promised value/);
  assert.match(text.overlap, /likely lower.*overlap.*another unnecessary/);
  assert.match(text.realised, /be realised by solutions you already run.*does not track what you have already implemented/);
});
