import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDocModel } from '../src/lib/docgen/docModel.js';

test('REQ-789: the consultant saving in a document is in the run currency, not USD', () => {
  const uc = { No: 'AI1-UC1', Name: 'Churn', 'Priority Score': 5 };
  const values = { 'AI1-UC1': { amount: 1000, currency: 'EUR' } };
  const model = buildDocModel({ businessName: 'B', useCases: [uc], values, options: {}, summary: [], foundations: [] });
  assert.equal(model.total.currency, 'EUR');
  assert.equal(model.consultant.currency, 'EUR');
});
