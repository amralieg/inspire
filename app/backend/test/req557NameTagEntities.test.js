const test = require('node:test');
const assert = require('node:assert/strict');
const { useCaseNameTag } = require('../lib/inspireJobParams');

test('a name stored with html entities encodes like the plain name', () => {
  assert.equal(useCaseNameTag('Sales &amp; Marketing &lt;Q3&gt;', 100), 'sales_marketing_q3');
  assert.equal(useCaseNameTag('Caf&#233; Scoring', 100), 'cafe_scoring');
});

test('a plain name is unchanged', () => {
  assert.equal(useCaseNameTag('Predict Customer Churn', 100), 'predict_customer_churn');
});
