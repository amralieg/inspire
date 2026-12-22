import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDocModel } from '../../src/lib/docgen/docModel.js';
import { docValuesOf } from '../../src/lib/docgen/docValues.js';

const UCS = [
  { No: 'N01-U01', Name: 'Cut account losses', Statement: 'a', Solution: 'b', 'Tables Involved': 'main.s.accounts', Subdomain: 'Risk', domain: 'Risk' },
  { No: 'N01-U02', Name: 'Flag account losses early', Statement: 'a', Solution: 'b', 'Tables Involved': 'main.s.accounts', Subdomain: 'Risk', domain: 'Risk' },
];
const totals = {
  use_cases: {
    'N01-U01': { status: 'calculated', amount: 10000000, currency: 'USD', counted: true },
    'N01-U02': { status: 'estimated', amount: 10000000, currency: 'USD', counted: false, overlap: { counted: false, with: 'N01-U01', not_counted: 10000000 } },
  },
};

test('a document total counts a pool of money shared by two use cases once', () => {
  const m = buildDocModel({ businessName: 'Acme', useCases: UCS, values: docValuesOf({ totals }), options: {} });
  assert.equal(m.total.amount, 10000000);
  assert.equal(m.useCases[1].value.amount, 10000000);
});

test('control: two use cases on different pools add up', () => {
  const both = { use_cases: { ...totals.use_cases, 'N01-U02': { status: 'estimated', amount: 4000000, currency: 'USD', counted: true } } };
  const m = buildDocModel({ businessName: 'Acme', useCases: UCS, values: docValuesOf({ totals: both }), options: {} });
  assert.equal(m.total.amount, 14000000);
});
