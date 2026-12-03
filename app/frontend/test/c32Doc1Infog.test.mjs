// c32_doc1 (REQ-561, T-DOC-13, RC7W-W5-01): the infographic use case page never prints table names, as chips or in the flow.
import test from 'node:test';
import assert from 'node:assert/strict';
import { storyPage } from '../src/lib/docgen/designs/infog/useCase.js';

test('the infographic story page prints no table name and has no Data used box', () => {
  const row = { No: 'P01-U01', Name: 'Predict late deliveries', 'Business Domain': 'Logistics', Statement: 'Planners cannot see late deliveries.', Solution: 'A model flags late deliveries.',
    'Analytics Technique': 'Classification', 'Tables Involved': 'main.sales.orders, main.sales.customers' };
  for (const orientation of ['landscape', 'portrait']) {
    const { svg } = storyPage(row, { orientation });
    for (const bad of ['orders', 'customers', 'Data used', 'data-table', 'data-box="data"']) assert.ok(!svg.includes(bad), `${orientation}: must not print "${bad}"`);
  }
});
