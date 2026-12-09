// c47 i43 (INS-AMR-21 follow-up): frontend unit tests for asks the coverage map listed with no automated test. Each name starts with its REQ id.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MEASURE_IMPACT_PARTS, SUMMARY_STEP, FIRST_RUN_STEP, IMPLEMENT_STEPS, impactPartOf, opensOnImpact } from '../src/lib/implementWizard.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const SHELL = join(HERE, '..', '..', 'agent', 'agent', 'app_shell');

test('REQ-052: the entity matching page offers Merge, Unmerge, and a Merge group / Unmerge group action', () => {
  const page = JSON.parse(readFileSync(join(SHELL, 'examples', 'entity_matching.json'), 'utf8')).records;
  assert.equal(page.undo, 'Unmerge');
  assert.deepEqual(page.group, { column: 'community', choice: 'merge', label: 'Merge group', undo: 'Unmerge group' });
  const choices = (page.choices || []).map((c) => c.id);
  assert.ok(choices.includes('merge'), `the row actions include merge: ${choices}`);
  assert.ok((page.choices || []).find((c) => c.id === 'merge').label === 'Merge');
});

test('REQ-089: Measure impact is two decisions (KPI, hold-back) asked on the Review & build step, not a separate Run step section', () => {
  assert.deepEqual(MEASURE_IMPACT_PARTS, ['kpi', 'holdout']);
  assert.ok(SUMMARY_STEP.sections.includes('kpi') && SUMMARY_STEP.sections.includes('holdout'));
  for (const step of [FIRST_RUN_STEP, ...IMPLEMENT_STEPS]) {
    assert.ok(!step.sections.some((s) => ['kpi', 'holdout', 'impact'].includes(s)), `${step.id} has no Measure impact section`);
  }
  assert.equal(impactPartOf({ step: 'holdout' }), 'holdout');
  assert.equal(impactPartOf({ step: 'impact' }), 'kpi');
  assert.equal(opensOnImpact({ step: 'run' }), false);
});
