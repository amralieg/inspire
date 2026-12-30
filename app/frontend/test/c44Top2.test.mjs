// REQ-587 (owner answer "Value order, top 2 run"): the default plan ticks the top 2 runs by value; the rest are listed unticked. Also the 'cancelled' failure title.
import test from 'node:test';
import assert from 'node:assert/strict';
import { planRuns, toggleRun, footerText, selectRecommended } from '../src/lib/runPlanner.js';
import { runOutcomeOf } from '../src/lib/runOutcome.js';

const mk = (n) => planRuns({ domains: Array.from({ length: n }, (_, i) => ({ name: `D${i}`, tables: [`c.s.t${i}a`, `c.s.t${i}b`], signal: 10 - i })), hubs: [] });

test('REQ-830 (supersedes REQ-587 top 2): 5 runs, every run is selected by default and listed in value order', () => {
  const { runs } = mk(5);
  assert.equal(runs.length, 5);
  assert.deepEqual(runs.map((r) => r.selected), [true, true, true, true, true]);
  assert.deepEqual(runs.map((r) => r.domain), ['D0', 'D1', 'D2', 'D3', 'D4']);
});

test('REQ-587: 2 or fewer runs are all selected', () => {
  assert.ok(mk(2).runs.every((r) => r.selected));
  assert.ok(mk(1).runs.every((r) => r.selected));
});

test('REQ-587/805/830: unticking a run takes it out of the selected total', () => {
  const state = toggleRun(mk(5), 'd3');
  assert.equal(state.runs.filter((r) => r.selected).length, 4);
  assert.equal(footerText(state, 'Discover'), '4 Runs now, 1 Waits');
});

test("a 'cancelled' run failure is titled Run cancelled, not Run failed", () => {
  const o = runOutcomeOf({ run_status: 'failed', run_failure_kind: 'cancelled' });
  assert.equal(o.failureTitle, 'Run cancelled');
  assert.equal(runOutcomeOf({ run_status: 'failed', run_failure_kind: 'weird' }).failureTitle, 'Run failed');
});

test('REQ-830: Match plan ticks every run by default; Select recommended ticks the top 3 and Deselect all clears', () => {
  const domains = Array.from({ length: 5 }, (_, i) => ({ name: `D${i}`, tables: [`c.s.t${i}a`, `c.s.t${i}b`], signal: 10 - i }));
  const userUseCases = domains.map((d, i) => ({ ref: `u${i}`, text: `case ${i}`, tables: d.tables, domain: d.name }));
  const plan = planRuns({ domains, hubs: [], userUseCases, runType: 'Match' });
  assert.equal(plan.runs.length, 5);
  assert.ok(plan.runs.every((r) => r.selected), 'every Match run is ticked by default');
  assert.deepEqual(selectRecommended(plan).runs.map((r) => r.selected), [true, true, true, false, false]);
});

test("REQ-231: run_status 'cancelled' is an ended run titled Run cancelled", () => {
  const o = runOutcomeOf({ run_status: 'cancelled' });
  assert.equal(o.failed, true);
  assert.equal(o.failureTitle, 'Run cancelled');
  assert.equal(runOutcomeOf({ run_status: 'warning' }).failed, false);
});
