// REQ-594f: projection Y1, Y2, Y3; CAPEX vs OPEX where applicable.
import test from 'node:test';
import assert from 'node:assert/strict';
import { projectionRows, rampShares } from '../src/lib/valueModel.js';

const projection = { years: [{ year: 1, likely: 400000 }, { year: 2, likely: 800000 }, { year: 3, likely: 1000000 }] };

test('REQ-594f: three projection years; CAPEX is the build cost in year 1 only, OPEX the run cost every year, net = gross - CAPEX - OPEX', () => {
  const rows = projectionRows(projection, { build_cost: 150000, run_cost_per_year: 50000 });
  assert.deepEqual(rows.map((r) => r.year), [1, 2, 3]);
  assert.deepEqual(rows.map((r) => r.capex), [150000, 0, 0]);
  assert.deepEqual(rows.map((r) => r.opex), [50000, 50000, 50000]);
  assert.deepEqual(rows.map((r) => r.net), [200000, 750000, 950000]);
});

test('REQ-594f: CAPEX and OPEX apply only where costs are typed; with none the rows are the gross', () => {
  const rows = projectionRows(projection, {});
  assert.deepEqual(rows.map((r) => [r.capex, r.opex, r.net]), [[0, 0, 400000], [0, 0, 800000], [0, 0, 1000000]]);
});

test('REQ-594f: the ramp gives one share per year, as fractions of 1', () => {
  const shares = rampShares({ ramp_pct: [40, 80, 100] });
  assert.deepEqual(shares, [0.4, 0.8, 1]);
  assert.equal(rampShares({}).length, 3);
});
