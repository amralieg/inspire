// D-SL-11 (REQ-418): the wizard shows the per-user identity choice only for a source with a row filter or column mask (or under Advanced
// settings once the App is built); a source without either never blocks a person. Pure rules, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { appAccessShown, wizardSteps } from '../src/lib/implementWizard.js';

const spec = { outputs: { app: true, merge: { app: '' }, app_placement: 'domain', app_access: 'sp' } };
const where = (scope) => wizardSteps('mvp', spec, { grouping: false, firstRun: false, ...scope }).find((s) => s.id === 'where');

test('D-SL-11: no row filter or column mask on the first build hides the identity step', () => {
  assert.equal(appAccessShown({ policied: false, editing: false }), false);
  assert.equal(where({ policied: false, editing: false }).panels.includes('app_access'), false);
});

test('D-SL-11: a policied source shows it, and Add/Remove/Vibe shows it under Advanced', () => {
  assert.equal(where({ policied: true, editing: false }).panels.includes('app_access'), true);
  const edit = where({ policied: false, editing: true });
  assert.deepEqual([edit.panels.includes('app_access'), edit.advanced], [true, ['app_access']]);
});
