import test from 'node:test';
import assert from 'node:assert/strict';
import { infographicFor } from '../src/lib/docgen/designs/infographic.js';

const row = { No: 'N01-U01', Name: 'Forecast demand', usecase: 'Forecast demand', 'Business Domain': 'Sales', Statement: 'Teams cannot see demand early.', Solution: 'A model scores demand daily.', 'Business Value': 'Planners act sooner.', 'Tables Involved': 'main.s.orders, main.s.stores', 'Analytics Technique': 'Forecasting', KPIs: [{ name: 'Waste rate', direction: 'decrease', unit: '%' }] };

test('REQ-625: the story page data step names the use case own tables', () => {
  const svg = infographicFor(row, { orientation: 'landscape', scenario: 'story' });
  assert.match(svg, /orders/);
  assert.match(svg, /stores/);
});
