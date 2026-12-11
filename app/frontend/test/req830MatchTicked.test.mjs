// REQ-830: the Match path ticks every run by default too (not only Discover); Deselect all clears; Select recommended ticks exactly the top 3.
import test from 'node:test';
import assert from 'node:assert/strict';
import { planRuns, selectRecommended, RECOMMENDED_RUNS } from '../src/lib/runPlanner.js';

const domains = Array.from({ length: 5 }, (_, i) => ({ name: `D${i}`, tables: [`c.s.t${i}a`, `c.s.t${i}b`], signal: 10 - i }));
const userUseCases = domains.map((d, i) => ({ ref: `uc${i}`, text: `use case ${i}`, tables: d.tables }));

test('REQ-830 Match: every run with a use case is ticked by default, and Select recommended ticks the top 3 only', () => {
  const plan = planRuns({ domains, hubs: [], runType: 'Match', userUseCases });
  assert.equal(plan.runs.length, 5);
  assert.deepEqual(plan.runs.map((r) => r.selected), [true, true, true, true, true]);
  assert.equal(RECOMMENDED_RUNS, 3);
  assert.deepEqual(selectRecommended(plan).runs.map((r) => r.selected), [true, true, true, false, false]);
});
