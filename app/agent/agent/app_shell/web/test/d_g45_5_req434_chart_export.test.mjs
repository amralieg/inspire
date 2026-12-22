import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withDisclaimer, VALUE_DISCLAIMER } from '../src/valueDisclaimer.js';

const optionOf = () => ({ grid: { left: 8, bottom: 30 }, xAxis: { type: 'category' }, yAxis: {}, series: [{ type: 'bar', data: [10, 20] }] });
const chartOf = (format) => ({ id: 'c', type: 'bar', title: 'T', x: { field: 'k' }, y: [{ field: 'v', format, currency: 'USD' }] });
const texts = (o) => [].concat(o.graphic || []).map((g) => g.style?.text);

test('REQ-434: an exported chart of a currency measure carries the disclaimer text', () => {
  const chart = chartOf('currency');
  const marked = withDisclaimer(chart, optionOf());
  assert.ok(texts(marked).includes(VALUE_DISCLAIMER));
  assert.equal(marked.grid.bottom, 30 + 44);
  assert.equal(marked.series[0].data.length, 2);
});

test('REQ-434 must-keep: a chart with no currency measure is exported unchanged', () => {
  const chart = chartOf('integer');
  const option = optionOf();
  assert.equal(withDisclaimer(chart, option), option);
});
