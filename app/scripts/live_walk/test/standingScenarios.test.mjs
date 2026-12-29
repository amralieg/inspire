import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { STANDING_SCENARIOS, scenarioProblems } from '../standingScenarios.mjs';

const REPO = new URL('../../../../', import.meta.url).pathname;

test('REQ-AUD-06 the three standing scenarios are in the catalog, always-run, with the right people', () => {
  assert.deepEqual(scenarioProblems(), []);
  assert.deepEqual(STANDING_SCENARIOS.map((s) => [s.installer, s.builder, s.runner]), [['A', 'A', 'A'], ['A', 'A', 'B'], ['A', 'B', 'C']]);
});

test('REQ-AUD-06 a catalog missing a scenario, not always-run, or with the same person on both sides is caught', () => {
  assert.match(scenarioProblems(STANDING_SCENARIOS.slice(0, 2)).join(), /missing scenario S3-B-builds-C-runs/);
  assert.match(scenarioProblems(STANDING_SCENARIOS.map((s) => ({ ...s, always: false }))).join(), /not always-run/);
  assert.match(scenarioProblems(STANDING_SCENARIOS.map((s) => (s.id === 'S2-A-installs-B-runs' ? { ...s, runner: 'A' } : s))).join(), /different person/);
  assert.match(scenarioProblems(STANDING_SCENARIOS.map((s) => (s.id === 'S3-B-builds-C-runs' ? { ...s, runner: 'B' } : s))).join(), /runner who is not the builder/);
});

test('REQ-AUD-06 every scenario names an in-process test that exists in the repo', () => {
  for (const s of STANDING_SCENARIOS) assert.ok(existsSync(REPO + s.test), s.test);
});
