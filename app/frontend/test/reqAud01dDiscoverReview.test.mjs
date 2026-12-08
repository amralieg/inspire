// REQ-AUD-01d: Discover-origin value rows (answers.origin 'discover') lead the shortlist when calculated, fill as not yet calculated when estimates,
// and make the run review due once (the agent cannot make it); with no such rows, or a review row already saved, nothing is due.
import test from 'node:test';
import assert from 'node:assert/strict';
import { discoverReviewDue, isCalculated } from '../src/lib/valueBulk.js';
import { valueShortlist } from '../src/lib/valueShortlist.js';

const total = { unit: 'USD', amount: 1000000 };
const row = (amount, origin, over = {}) => ({ yearly: { total: { unit: 'USD', amount }, calculated: true }, answers: { shape: 2, calculated: true, origin, plan: { review: { approved: true, accepted_amount: amount } } }, ...over });
const ucs = ['A', 'B', 'C'].map((No, i) => ({ No, 'Inspire Score': 9 - i }));
const idOf = (uc) => uc.No;

test('a calculated discover row leads the shortlist; a defaults discover row fills as not yet calculated', () => {
  const byId = { B: row(total.amount, 'discover'), C: { yearly: { total, calculated: false }, answers: { shape: 2, source: 'defaults', origin: 'discover' } } };
  assert.equal(isCalculated(byId.B), true);
  assert.equal(isCalculated(byId.C), false);
  const { shortlist } = valueShortlist(ucs, byId, idOf);
  assert.deepEqual(shortlist.map((s) => [s.uc.No, s.notYetCalculated]), [['B', false], ['A', true], ['C', true]]);
});

test('the run review is due while discover rows exist and no review row does', () => {
  assert.equal(discoverReviewDue({ A: row(5, 'discover') }), true);
  assert.equal(discoverReviewDue({ A: row(5, 'discover'), __run_review__: { yearly: {}, answers: { review: {} } } }), false);
  assert.equal(discoverReviewDue({ A: row(5, undefined) }), false);
  assert.equal(discoverReviewDue({}), false);
  assert.equal(discoverReviewDue(undefined), false);
});
