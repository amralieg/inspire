// REQ-625 (Amr "info graphic is also poor, very little info, does not tell the story of the use case, very little graphics"): the use case infographic
// tells the story in four parts (why = problem, what = approach and data, benefit = KPIs, value), each with an icon, its own words and a graphic from the data.
import test from 'node:test';
import assert from 'node:assert/strict';
import { infographicFor } from '../src/lib/docgen/designs/infographic.js';

const UC = { No: 'P01-U01', Name: 'Predict late deliveries before they happen', 'Business Domain': 'Logistics',
  Statement: 'Planners find out about late deliveries only after customers complain, 14.6 hours too late. Late orders cost the network $2.4M a year in refunds.',
  Solution: 'A model scores every open order, flags the ones likely to miss their date and suggests a reroute.',
  'Analytics Technique': 'Classification', 'Tables Involved': 'main.sales.orders, main.sales.shipments, main.ops.carriers',
  'Business Value': 'Fewer refunds and happier customers. At stake: $2.4M a year.', KPIs: [{ name: 'On-time delivery rate', direction: 'increase' }, { name: 'Refund cost', direction: 'decrease' }],
  Beneficiary: 'Logistics planners', Sponsor: 'COO', 'Decision Cadence': 'Hourly' };
const part = (svg, k) => new RegExp(`<g data-ig="${k}">(.*?)(?=<g data-ig=|</svg>)`, 's').exec(svg)?.[1] || '';

test('REQ-625: each of the four parts has an icon, its own words and one graphic from the use case data, in both orientations', () => {
  for (const orientation of ['landscape', 'portrait']) {
    const svg = infographicFor(UC, { orientation, scenario: 'journey' });
    for (const [k, gfx] of [['why', 'figure'], ['what', 'flow'], ['benefit', 'kpis'], ['value', 'valuebar']]) {
      const p = part(svg, k);
      assert.ok(p.includes(`data-gfx="${gfx}"`), `${orientation} ${k}: graphic ${gfx}`);
      assert.ok(/data-icon="/.test(p), `${orientation} ${k}: icon`);
      assert.ok((p.match(/<tspan/g) || []).length >= 1, `${orientation} ${k}: its own words`);
    }
    assert.ok(part(svg, 'benefit').includes('On-time delivery rate'), `${orientation}: the KPIs are named`);
  }
});

test('REQ-625 must-fail: a use case with no data still draws the four parts and nothing from another use case', () => {
  const svg = infographicFor({ No: 'P09-U09', Name: 'Bare case' }, { orientation: 'landscape', scenario: 'journey' });
  for (const k of ['why', 'what', 'benefit', 'value']) assert.ok(part(svg, k).length > 0, `${k} part exists`);
  assert.ok(!svg.includes('late deliveries'), 'no text from another use case');
});
