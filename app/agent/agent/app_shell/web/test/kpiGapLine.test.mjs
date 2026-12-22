import test from 'node:test';
import assert from 'node:assert/strict';

test('REQ-068: the Measurement gap line names the KPI in business words, not its column id', async () => {
  const { kpiGapLine } = await import('../src/impact.js');
  const line = kpiGapLine({ kpi_name: 'net_revenue_growth', kpi_latest: 80, kpi_direction: 'increase', kpi_unit: '%' }, 100);
  assert.equal(line, 'Net revenue growth: 20% to go');
  assert.equal(kpiGapLine({ kpi_name: '' }, 100), '');
});
