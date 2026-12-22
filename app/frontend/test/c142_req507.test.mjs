import test from 'node:test';
import assert from 'node:assert/strict';
import { chartPoints, citationLine } from '../src/lib/macroData.js';

test('REQ-507 a public series charts each period once and the forecast never repeats a measured period', () => {
  const series = { points: [
    { period: '2021', value: 3 }, { period: '2020', value: 1 }, { period: '2020', value: 2 },
    { period: '2021', value: 9, forecast: true }, { period: '2022', value: 4, forecast: true }, { period: '2022', value: 5, forecast: true },
  ], citation: { name: 'Source', indicator: 'GDP', country: 'US', fetched_at: '2026-01-02T00:00:00Z' } };
  const { history, forecast } = chartPoints(series);
  assert.deepEqual(history, [{ x: '2020', y: 2 }, { x: '2021', y: 3 }]);
  assert.deepEqual(forecast, [{ x: '2022', y: 5 }]);
  assert.match(citationLine(series), /2020-2021/);
});
