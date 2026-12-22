const test = require('node:test');
const assert = require('node:assert');
const { implementQueryTags } = require('../implementRoutes');

test('REQ-340: implement requests carry the encoded use case name beside the id', () => {
  const tags = implementQueryTags({ query: { use_case_id: 'UC-1' }, body: { spec: { use_case_name: 'Predict Customer Churn' } } });
  assert.equal(tags.dbx_inspire_ai_usecase_id, 'UC-1');
  assert.equal(tags.dbx_inspire_ai_usecase_name, 'predict_customer_churn');
});

test('REQ-340: no name leaves the name tag empty', () => {
  assert.equal(implementQueryTags({ query: { use_case_id: 'UC-1' }, body: {} }).dbx_inspire_ai_usecase_name, '');
});
