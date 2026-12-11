// REQ-418 / D-SL-10B: a built App reads with its service principal by default. The "who sees which rows" choice is asked only where a
// source has a row filter or column mask, or under Advanced settings once the App is built (Add/Remove/Vibe). Pure rules, no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_ACCESS_CHOICES, APP_ACCESS_DEFAULT, APP_ACCESS_POLICY_WHY, appAccessShown, wizardSteps } from '../src/lib/implementWizard.js';

const appSpec = () => ({ outputs: { app: true, merge: { app: '' }, app_placement: 'domain', app_access: APP_ACCESS_DEFAULT } });
const NONE = { grouping: false, firstRun: false };
const where = (scope) => wizardSteps('mvp', appSpec(), scope).find((step) => step.id === 'where');

test('a built App reads as each viewer (per-user) by default, and the service principal is the opt-in', () => {
  assert.equal(APP_ACCESS_DEFAULT, 'user');
  assert.equal(APP_ACCESS_CHOICES[0].id, 'user');
});

test('a source with no row filter or column mask hides the identity step, and the rest of the App panels stay', () => {
  const step = where({ ...NONE, policied: false, editing: false });
  assert.equal(step.panels.includes('app_access'), false);
  assert.ok(step.panels.includes('app_place') && step.panels.includes('app_look'));
  assert.equal(step.panels.includes('app_features'), false, 'app_features has its own What people can do step'); // sync implement#2 ea5d53ac2
});

test('a source with a row filter or column mask shows the identity step, with its one plain line', () => {
  const step = where({ ...NONE, policied: true, editing: false });
  assert.equal(step.panels.includes('app_access'), true);
  assert.equal(step.advanced.includes('app_access'), false);
  assert.match(APP_ACCESS_POLICY_WHY, /row filter or column mask/);
});

test('Add/Remove/Vibe (an App already built) shows the per-user choice under Advanced settings, with or without policies', () => {
  for (const policied of [false, true]) {
    const step = where({ ...NONE, policied, editing: true });
    assert.equal(step.panels.includes('app_access'), true, `policied=${policied}`);
    assert.deepEqual(step.advanced, ['app_access'], `policied=${policied}`);
  }
});

test('with no scope given, the identity step is hidden: the App reads with its service principal', () => {
  assert.equal(appAccessShown(undefined), false);
  assert.equal(where(undefined).panels.includes('app_access'), false);
});

// unt40 (REQ-418): the section list and the Advanced list follow the same rule as the panel list, so no code path can open the identity choice.
test('the identity choice is in the step sections only where it is asked, and under Advanced only when the App is being changed', () => {
  const plain = where({ ...NONE, policied: false, editing: false });
  assert.equal(plain.sections.includes('app_access'), false, 'a source with no policies does not list the identity section');
  assert.equal((plain.advanced || []).includes('app_access'), false);
  const policied = where({ ...NONE, policied: true, editing: false });
  assert.equal(policied.sections.includes('app_access'), true);
  assert.equal((policied.advanced || []).includes('app_access'), false, 'a first build asks it up front, not under Advanced');
  const editing = where({ ...NONE, policied: false, editing: true });
  assert.deepEqual(editing.advanced, ['app_access'], 'Add/Remove/Vibe keeps it under Advanced settings');
});
