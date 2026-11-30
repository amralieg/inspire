// RC3-W4b-02/03 (rc.3 run feedback 04): the strategy PDF printed "UNKNOWN FROM METADATA.", "[ASSUMPTION ...]", table names, schemas and join phrases.
// Generic fixture, no business names. A strategy document is read by business people: none of these strings may print, the business sentence stays.
import test from 'node:test';
import assert from 'node:assert/strict';
import { strategyPagesSvg } from '../src/lib/strategyDoc.js';

const flat = (svg) => svg.replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ');
const uc = (id, extra = {}) => ({
  No: id, Name: 'Reduce stock waste', usecase: 'Reduce stock waste', 'Business Domain': 'Operations', Subdomain: 'Planning', type: 'Opportunity', 'Analytics Technique': 'Forecasting',
  Statement: 'Waste is high. UNKNOWN FROM METADATA. Stores over-order.',
  Solution: "Forecasts demand using the 'samples.bakehouse' schema, so ordering matches sales. It joins sales_transactions with sales_customers on customerID.",
  'Business Value': 'Cuts waste from samples.bakehouse.sales_transactions by a third.',
  Beneficiary: 'Operations Manager', Sponsor: 'COO',
  'Business Priority Alignment': '[ASSUMPTION inferred from the name only] Priorities include lower waste. UNKNOWN FROM METADATA.',
  'Strategic Goals Alignment': 'Grow Margin', 'Tables Involved': 'samples.bakehouse.sales_transactions, samples.bakehouse.sales_customers',
  Quality: 'High', 'Quality Score': 4, 'Inspire Score': 8, Priority: 8, Value: 4, Feasibility: 4, ...extra,
});
const ARGS = {
  businessName: 'Acme', summary: ['Acme sells through stores.'], values: {},
  useCases: [uc('N01-U01'), uc('N02-U01', { 'Strategic Goals Alignment': '' })],
  foundations: [{ id: 'F1', name: 'Sales core', tables: ['samples.bakehouse.sales_transactions', 'samples.bakehouse.sales_customers'], joins: [{ left: 'sales_transactions.customerID', right: 'sales_customers.customerID' }], use_cases: ['N01-U01', 'N02-U01'], use_case_count: 2 }],
};

test('RC3-W4b-02/03: the strategy document prints no placeholder, marker, table, schema or join text', () => {
  const t = strategyPagesSvg(ARGS).map(flat).join(' ');
  assert.doesNotMatch(t, /UNKNOWN FROM METADATA|ASSUMPTION/);
  assert.doesNotMatch(t, /samples\.bakehouse|bakehouse/);
  assert.doesNotMatch(t, /sales_transactions|sales_customers|sales transactions with|customerID/);
  assert.match(t, /Waste is high\./);
  assert.match(t, /Stores over-order\./);
  assert.match(t, /ordering matches sales/);
});
