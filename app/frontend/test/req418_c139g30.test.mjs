// REQ-418 (c139g30): the identity step shows in the build wizard only when a source has a row filter or column mask; Add/Remove/Vibe
// shows it under Advanced. Runs the real wizardSteps. The must-fail case loads a mutated copy of the module that always shows the step.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { APP_ACCESS_DEFAULT, wizardSteps } from '../src/lib/implementWizard.js';

const spec = { outputs: { app: true, merge: { app: '' }, app_placement: 'domain', app_access: APP_ACCESS_DEFAULT } };
const NONE = { grouping: false, firstRun: false };
const where = (scope) => wizardSteps('mvp', spec, scope).find((s) => s.id === 'where');
const showsIdentity = (scope) => where(scope).panels.includes('app_access');

test('REQ-418 must-keep: hidden for a plain source, shown for a policied source, under Advanced after the first version', () => {
  assert.equal(showsIdentity({ ...NONE, policied: false, editing: false }), false);
  assert.equal(showsIdentity({ ...NONE, policied: true, editing: false }), true);
  assert.deepEqual(where({ ...NONE, policied: true, editing: false }).advanced.includes('app_access'), false);
  assert.deepEqual(where({ ...NONE, policied: false, editing: true }).advanced, ['app_access']);
});

test('REQ-418 must-fail: an implementWizard whose appAccessShown always says yes shows the identity step for a plain source', async () => {
  const file = new URL('../src/lib/implementWizard.js', import.meta.url);
  const real = readFileSync(file, 'utf8');
  const planted = real
    .replace(/from '(\.[^']+)'/g, (_, rel) => `from '${new URL(rel, file).href}'`)
    .replace('export const appAccessShown = (scope) => Boolean(scope?.policied || scope?.editing);', 'export const appAccessShown = () => true;');
  assert.notEqual(planted, real, 'the mutant was planted');
  const mutant = await import(`data:text/javascript,${encodeURIComponent(planted)}`);
  const plain = { ...NONE, policied: false, editing: false };
  assert.equal(mutant.wizardSteps('mvp', spec, plain).find((s) => s.id === 'where').panels.includes('app_access'), true, 'the planted wizard shows the step');
  assert.equal(showsIdentity(plain), false, 'the real wizard does not');
});

test('REQ-418: the spec sent for a plain first build runs the App as the service principal; a policied source or an edit keeps the choice', async () => {
  const { sentSpec, defaultSpecFromUseCase, withAppAccess } = await import('../src/lib/implementWizard.js');
  const base = withAppAccess(defaultSpecFromUseCase({ id: 'UC-1', name: 'Predict churn' }, {}), 'user');
  base.outputs.app = true;
  const sent = (scope) => sentSpec(base, null, null, null, {}, null, '', scope).outputs.app_access;
  assert.equal(sent({ policied: false, editing: false }), 'sp');
  assert.equal(sent({ policied: true, editing: false }), 'user');
  assert.equal(sent({ policied: false, editing: true }), 'user');
});
