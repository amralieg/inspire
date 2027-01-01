// REQ-457 REQ-457a: the first step chooses Standard or Advanced; Standard is What, Look, Build; Measure is no longer a wizard step.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILD_ADVANCED, BUILD_STANDARD, NO_SCOPE_STEPS, defaultSpecFromUseCase, initialStepId, specFromLatest, withBlanksFilled, stepErrors, wizardSteps } from '../../src/lib/implementWizard.js';

const base = defaultSpecFromUseCase({}, { warehouseId: 'wh', inspireDatabase: 'cat.sch', sessionId: 1 });
const withApp = { ...base, outputs: { ...base.outputs, app: true, app_placement: 'domain', merge: {} } };
const noApp = { ...base, outputs: { ...base.outputs, app: false } };
const joined = { ...withApp, outputs: { ...withApp.outputs, merge: { app: 'sales-hub', dashboard: '', genie_space: '' } } };
const FULL = { ...NO_SCOPE_STEPS, grouping: true, firstRun: true };
const ids = (spec, scope) => wizardSteps('mvp', spec, scope).map((s) => s.id);
const labels = (spec, scope) => wizardSteps('mvp', spec, scope).map((s) => s.label);
const sectionsOf = (spec, scope) => new Set(wizardSteps('mvp', spec, scope).flatMap((s) => s.sections));

test('1: the choice values', () => {
  assert.equal(BUILD_STANDARD, 'standard');
  assert.equal(BUILD_ADVANCED, 'advanced');
});

test('2: Standard with an App is How to build, What, Look, Build', () => {
  const scope = { ...FULL, build: BUILD_STANDARD };
  assert.deepEqual(ids(withApp, scope), ['how', 'delivery', 'where', 'summary']);
  assert.deepEqual(labels(withApp, scope), ['How to build', 'What', 'Look', 'Build']);
});

test('3: Standard with no App drops Look', () => {
  assert.deepEqual(ids(noApp, { ...FULL, build: BUILD_STANDARD }), ['how', 'delivery', 'summary']);
});

test('4: Standard Look on a joined App shows only the App place', () => {
  const look = wizardSteps('mvp', joined, { ...FULL, build: BUILD_STANDARD }).find((s) => s.id === 'where');
  assert.deepEqual(look.panels, ['app_place']);
});

test('5: Advanced is today\'s steps after How to build, with no Measure step', () => {
  const scope = { ...FULL, build: BUILD_ADVANCED };
  assert.deepEqual(ids(withApp, scope), ['how', 'delivery', 'data', 'grouping', 'first_run', 'features', 'where', 'summary']);
  assert.deepEqual(labels(withApp, scope), ['How to build', 'What to deliver', 'Data & results', 'Data groups', 'First run', 'What people can do', 'Where it lives', 'Review & build']);
  assert.deepEqual(ids(noApp, { ...NO_SCOPE_STEPS, firstRun: true, build: BUILD_ADVANCED }), ['how', 'delivery', 'data', 'first_run', 'summary']);
});

test('6: no build choice in the scope counts as Advanced', () => {
  assert.deepEqual(ids(withApp, FULL), ids(withApp, { ...FULL, build: BUILD_ADVANCED }));
});

test('7: Standard checks every section Advanced checks (a hidden setting can still block the build)', () => {
  for (const spec of [withApp, noApp, joined]) {
    assert.deepEqual([...sectionsOf(spec, { ...FULL, build: BUILD_STANDARD })].sort(), [...sectionsOf(spec, { ...FULL, build: BUILD_ADVANCED })].sort());
  }
});

test('8: the measure settings are checked on the last step in both modes', () => {
  const bad = { ...withApp, holdout: { enabled: true, share: 60 } };
  for (const build of [BUILD_STANDARD, BUILD_ADVANCED]) {
    assert.ok(stepErrors('summary', bad, { scopeSteps: { ...FULL, build } }, 'mvp').length > 0, `${build}: Build reports the holdout share`);
  }
});

test('9: old Measure links open the last step, never a missing step', () => {
  for (const step of ['measure', 'impact', 'stake', 'kpi', 'holdout', 'money']) {
    for (const build of [BUILD_STANDARD, BUILD_ADVANCED]) {
      assert.equal(initialStepId({ step }, 'mvp', withApp, { ...FULL, build }), 'summary', `${step} (${build})`);
    }
  }
});

test('10: Advanced-only links stay on their step when the scope says Advanced', () => {
  assert.equal(initialStepId({ step: 'data' }, 'mvp', withApp, { ...FULL, build: BUILD_ADVANCED }), 'data');
  assert.equal(initialStepId({ step: 'run' }, 'mvp', withApp, { ...FULL, build: BUILD_ADVANCED }), 'first_run');
});

test('11: REQ-478 the Build step never prints the raw app identity (app-xxxx name) to a business user', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../../src/pages/ImplementWizard.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /run live as \$\{preflight\.identity\}/, 'the permission checks header names no raw identity');
  assert.doesNotMatch(src, /Checked live as \{outputCheck\.identity\}/, 'the result table check names no raw identity');
});

test('12: REQ-457a the short What, Look, Build labels belong to Standard only; Advanced keeps its long labels and never lists Measure', () => {
  const adv = labels(withApp, { ...FULL, build: BUILD_ADVANCED });
  assert.ok(!adv.includes('Measure'), adv.join());
  for (const short of ['What', 'Look', 'Build']) assert.ok(!adv.includes(short), `${short} is a Standard label: ${adv.join()}`);
  const std = labels(withApp, { ...FULL, build: BUILD_STANDARD });
  assert.equal(new Set(std).size, std.length, 'no repeated label');
  assert.equal(std[0], 'How to build', 'the first step is the question, in both modes');
  assert.equal(adv[0], 'How to build');
});

test('REQ-1640: the goal and decision owner come from what the use case knows, and a saved blank never wipes them', () => {
  const uc = { statement: '', 'Business Value': 'Fewer late payments', beneficiary: 'Credit lead', sponsor: 'Finance head' };
  const fallback = defaultSpecFromUseCase(uc, { warehouseId: 'wh', inspireDatabase: 'cat.sch', sessionId: 1 });
  assert.equal(fallback.use_case.goal, 'Fewer late payments', 'the goal is drafted from the business value when there is no statement');
  assert.equal(fallback.use_case.decision_owner, 'Credit lead', 'the decision owner is who the use case helps');
  const blank = { ...fallback, use_case: { goal: ' ', decision_owner: '', success_measures: [''] }, config: { ...fallback.config, result_table: '' } };
  const loaded = specFromLatest({ spec_json: blank }, fallback);
  assert.equal(loaded.use_case.goal, 'Fewer late payments');
  assert.equal(loaded.use_case.decision_owner, 'Credit lead');
  assert.equal(loaded.config.result_table, fallback.config.result_table);
  const kept = withBlanksFilled({ ...fallback, use_case: { ...fallback.use_case, goal: 'Typed goal', decision_owner: 'Typed owner' } }, fallback);
  assert.deepEqual([kept.use_case.goal, kept.use_case.decision_owner], ['Typed goal', 'Typed owner'], 'what the person typed is kept');
});
