import test from 'node:test';
import assert from 'node:assert/strict';
import { drawInfographic } from '../src/lib/generateDocs.js';

const UC = { No: 'P01-U01', Name: 'Predict late deliveries before they happen', 'Business Domain': 'Logistics',
  Statement: 'Planners find out about late deliveries only after customers complain, 14.6 hours too late. Late orders cost the network $2.4M a year in refunds.',
  Solution: 'A model scores every open order, flags the ones likely to miss their date and suggests a reroute.',
  'Analytics Technique': 'Classification', 'Tables Involved': 'main.sales.orders, main.sales.shipments, main.ops.carriers',
  'Business Value': 'Fewer refunds and happier customers. At stake: $2.4M a year.', KPIs: [{ name: 'On-time delivery rate', direction: 'increase' }, { name: 'Refund cost', direction: 'decrease' }] };
const LABELS = { why: 'Why', what: 'What', benefit: 'Benefit', value: 'Value', notCalc: 'Not calculated' };
const offline = async () => { throw new Error('503'); };
const words = (svg) => svg.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const STORY = { problem: /14\.6 hours too late/, approach: /A model scores every open order/, data: /3 tables/, kpis: /On-time delivery rate[\s\S]*Refund cost/, value: /\$2\.4M a year/ };
const missing = (text) => Object.entries(STORY).filter(([, re]) => !re.test(text)).map(([k]) => k);

test('REQ-625: the infographic the Strategy Docs file draws tells the use case story (problem, data, approach, KPIs, value) with icons, in both orientations', async () => {
  for (const orientation of ['landscape', 'portrait']) {
    const svg = await drawInfographic(UC, { options: { orientation }, value: { amount: 2400000, currency: 'USD' }, labels: LABELS, post: offline });
    assert.deepEqual(missing(words(svg)), [], `${orientation}: story parts missing`);
    assert.ok((svg.match(/data-icon="/g) || []).length >= 4, `${orientation}: icons`);
    assert.ok(/<(path|circle|rect|polygon)\b/.test(svg), `${orientation}: graphics`);
  }
});

test('REQ-625 must-fail: an infographic that only names the use case is caught', () => {
  assert.deepEqual(missing('Predict late deliveries before they happen $2.4M a year'), ['problem', 'approach', 'data', 'kpis']);
});

test('REQ-625: a different use case draws its own facts and none of this one', async () => {
  const other = { No: 'P02-U01', Name: 'Group similar stores', 'Business Domain': 'Retail', Statement: 'Store managers treat every store the same.', Solution: 'Clustering groups stores by sales shape.', 'Analytics Technique': 'Clustering', 'Tables Involved': 'main.s.stores', 'Business Value': 'Better stock.', KPIs: [{ name: 'Stock turn', direction: 'increase' }] };
  const svg = words(await drawInfographic(other, { options: { orientation: 'landscape' }, labels: LABELS, post: offline }));
  assert.ok(!/late deliveries|On-time delivery rate|14\.6 hours/.test(svg));
  assert.ok(/Stock turn/.test(svg));
});
