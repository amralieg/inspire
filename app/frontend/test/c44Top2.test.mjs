// REQ-587 (owner answer "Value order, top 2 run"): the default plan ticks the top 2 runs by value; the rest are listed unticked. Also the 'cancelled' failure title.
import test from 'node:test';
import assert from 'node:assert/strict';
import { planRuns, toggleRun, footerText } from '../src/lib/runPlanner.js';
import { runOutcomeOf } from '../src/lib/runOutcome.js';

const mk = (n) => planRuns({ domains: Array.from({ length: n }, (_, i) => ({ name: `D${i}`, tables: [`c.s.t${i}a`, `c.s.t${i}b`], signal: 10 - i })), hubs: [] });

test('REQ-587: 5 runs, only the 2 highest-value are selected, the rest are unselected but listed', () => {
  const { runs } = mk(5);
  assert.equal(runs.length, 5);
  assert.deepEqual(runs.map((r) => r.selected), [true, true, false, false, false]);
  assert.deepEqual(runs.map((r) => r.domain), ['D0', 'D1', 'D2', 'D3', 'D4']);
});

test('REQ-587: 2 or fewer runs are all selected', () => {
  assert.ok(mk(2).runs.every((r) => r.selected));
  assert.ok(mk(1).runs.every((r) => r.selected));
});

test('REQ-587/805: ticking another run counts it in the selected total', () => {
  const state = toggleRun(mk(5), 'd3');
  assert.equal(state.runs.filter((r) => r.selected).length, 3);
  assert.equal(footerText(state, 'Discover'), '3 Runs now, 2 Waits');
});

test("a 'cancelled' run failure is titled Run cancelled, not Run failed", () => {
  const o = runOutcomeOf({ run_status: 'failed', run_failure_kind: 'cancelled' });
  assert.equal(o.failureTitle, 'Run cancelled');
  assert.equal(runOutcomeOf({ run_status: 'failed', run_failure_kind: 'weird' }).failureTitle, 'Run failed');
});
