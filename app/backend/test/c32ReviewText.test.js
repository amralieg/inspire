// c32_val1 RC7W-W4-06 (T-VAL-02/04): the review prompt forbids figures in the reason, and the "Saved as an estimate." line never ends in two full stops.
const test = require('node:test');
const assert = require('node:assert/strict');
const VR = require('../lib/valueReview');

test('the review prompt tells the model to name no figure in reason', () => {
  const [system] = VR.reviewMessages({ useCase: { use_case: 'x' }, businessName: 'b', anchor: null, amount: 1000, drivers: [] });
  assert.match(system.content, /reason names no figure/);
});

test('the not-approved line has one full stop after the reason', async () => {
  const { reviewLineOf } = await import('../../frontend/src/lib/valueWizard.js');
  const line = reviewLineOf({ approved: false, reason: 'Too high for this business.', amount: 100 }, { amount: 100, unit: 'USD' });
  assert.equal(line, 'Not approved by a model review: Too high for this business. Saved as an estimate.');
});
