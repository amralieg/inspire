// REQ-625 (Amr "does not tell the story of the use case"): each part of the infographic carries this use case's own facts, not generic filler.
import test from 'node:test';
import assert from 'node:assert/strict';
import { infographicFor } from '../src/lib/docgen/designs/infographic.js';

const UC = { No: 'P01-U01', Name: 'Predict late deliveries before they happen', 'Business Domain': 'Logistics',
  Statement: 'Planners find out about late deliveries only after customers complain, 14.6 hours too late. Late orders cost the network $2.4M a year in refunds.',
  Solution: 'A model scores every open order, flags the ones likely to miss their date and suggests a reroute.',
  'Analytics Technique': 'Classification', 'Tables Involved': 'main.sales.orders, main.sales.shipments, main.ops.carriers',
  'Business Value': 'Fewer refunds and happier customers. At stake: $2.4M a year.', KPIs: [{ name: 'On-time delivery rate', direction: 'increase' }, { name: 'Refund cost', direction: 'decrease' }] };
const part = (svg, k) => new RegExp(`<g data-ig="${k}">(.*?)(?=<g data-ig=|</svg>)`, 's').exec(svg)?.[1] || '';
const text = (s) => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('REQ-625 must-keep: the problem figure, the data tables, both KPIs and the value show in their own parts', () => {
  for (const orientation of ['landscape', 'portrait']) {
    const svg = infographicFor(UC, { orientation, scenario: 'journey' });
    assert.match(text(part(svg, 'why')), /14\.6/, `${orientation} why: the figure from the statement`);
    assert.match(text(part(svg, 'what')), /A model scores every open order.*3 tables/, `${orientation} what: the approach and the table count`);
    const benefit = text(part(svg, 'benefit'));
    assert.ok(benefit.includes('On-time delivery rate') && benefit.includes('Refund cost'), `${orientation} benefit: both KPIs`);
    assert.match(text(part(svg, 'value')), /2\.4/, `${orientation} value: the amount at stake`);
  }
});

test('REQ-625 must-fail guard: another use case\'s facts change the output, so the checks above read the data', () => {
  const other = infographicFor({ ...UC, Statement: 'Agents wait 31 minutes for approvals.', 'Tables Involved': 'main.hr.requests', KPIs: [{ name: 'Approval time', direction: 'decrease' }], 'Business Value': 'At stake: $9.9M a year.' }, { orientation: 'landscape', scenario: 'journey' });
  assert.ok(!/14\.6/.test(text(part(other, 'why'))) && !text(part(other, 'benefit')).includes('On-time delivery rate') && !/2\.4/.test(text(part(other, 'value'))));
  assert.match(text(part(other, 'why')), /31/);
});
