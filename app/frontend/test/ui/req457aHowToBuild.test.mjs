// REQ-457a: the first step asks "How should I build the App?"; Standard (What, Look, Build) is the default and recommended; the choice is remembered per use case.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BUILD_QUESTION, BUILD_STANDARD, BUILD_ADVANCED, NO_SCOPE_STEPS, defaultSpecFromUseCase, wizardSteps } from '../../src/lib/implementWizard.js';
import { readBuildChoice, writeBuildChoice } from '../../src/lib/wizardDraft.js';

const spec = defaultSpecFromUseCase({}, { warehouseId: 'wh', inspireDatabase: 'cat.sch', sessionId: 1 });
const app = { ...spec, outputs: { ...spec.outputs, app: true, app_placement: 'domain', merge: {} } };
const FULL = { ...NO_SCOPE_STEPS, grouping: true, firstRun: true };
const memory = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) }; };

test('REQ-457a: the question is "How should I build the App?" and Standard is What, Look, Build while Advanced keeps every step', () => {
  assert.equal(BUILD_QUESTION, 'How should I build the App?');
  assert.deepEqual(wizardSteps('mvp', app, { ...FULL, build: BUILD_STANDARD }).map((s) => s.label), ['How to build', 'What', 'Look', 'Build']);
  const advanced = wizardSteps('mvp', app, { ...FULL, build: BUILD_ADVANCED }).map((s) => s.label);
  assert.ok(advanced.length > 4 && advanced[0] === 'How to build' && advanced.includes('Data & results'));
});

test('REQ-457a: the choice is remembered per use case and an unknown value is never stored', () => {
  const storage = memory();
  const ctx = (useCaseId) => ({ host: 'ws', inspireDatabase: 'cat.sch', sessionId: 1, useCaseId });
  assert.equal(readBuildChoice(ctx('N01-U01'), storage), '', 'nothing remembered: the caller defaults to Standard');
  assert.equal(writeBuildChoice(ctx('N01-U01'), BUILD_ADVANCED, storage), true);
  assert.equal(readBuildChoice(ctx('N01-U01'), storage), BUILD_ADVANCED);
  assert.equal(readBuildChoice(ctx('N01-U02'), storage), '', 'another use case is not affected');
  assert.equal(writeBuildChoice(ctx('N01-U02'), 'turbo', storage), false);
});
