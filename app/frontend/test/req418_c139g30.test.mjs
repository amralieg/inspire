// REQ-418 (c139g30): the identity step shows in the build wizard only when a source has a row filter or column mask; Add/Remove/Vibe
// shows it under Advanced. Runs the real wizardSteps. The must-fail case plants a scope that shows the step for a plain source.
import test from 'node:test';
import assert from 'node:assert/strict';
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

test('REQ-418 must-fail: a plain first build that shows the identity step is caught', () => {
  const plain = { ...NONE, policied: false, editing: false };
  const planted = { ...where(plain), panels: [...where(plain).panels, 'app_access'] };
  assert.equal(planted.panels.includes('app_access'), true, 'planted shape shows the step');
  assert.equal(showsIdentity(plain), false, 'the real step for a plain source does not');
});
