import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as wizard from '../src/lib/implementWizard.js';

const spec = (access) => ({ outputs: { app: true, merge: { app: '' }, app_access: access, app_options: { alerts: true } } });
const plain = { policied: false, editing: false };

test('REQ-418 must-keep: a build whose identity step is hidden runs as the App service principal', () => {
  assert.equal(wizard.withHiddenAppAccess(spec('user'), plain).outputs.app_access, 'sp');
  assert.equal(wizard.withHiddenAppAccess(spec('user'), plain).outputs.app_options.alerts, true);
});

test('REQ-418 must-keep: a policied source or an App being changed keeps the person\'s own pick', () => {
  assert.equal(wizard.withHiddenAppAccess(spec('user'), { policied: true, editing: false }).outputs.app_access, 'user');
  assert.equal(wizard.withHiddenAppAccess(spec('user'), { policied: false, editing: true }).outputs.app_access, 'user');
  assert.equal(wizard.withHiddenAppAccess(spec('sp'), { policied: true, editing: false }).outputs.app_access, 'sp');
});

test('REQ-418 must-keep: a spec with no App is untouched', () => {
  const none = { outputs: { app: false, app_access: 'user' } };
  assert.equal(wizard.withHiddenAppAccess(none, plain), none);
});

test('REQ-418 must-fail: a wizard whose hidden-step rule is a no-op leaves the plain build on per-user', async () => {
  const file = new URL('../src/lib/implementWizard.js', import.meta.url);
  const real = readFileSync(file, 'utf8');
  const planted = real
    .replace(/from '(\.[^']+)'/g, (_, rel) => `from '${new URL(rel, file).href}'`)
    .replace(/export const withHiddenAppAccess = .*\n/, 'export const withHiddenAppAccess = (spec) => spec;\n');
  assert.notEqual(planted, real);
  const mutant = await import(`data:text/javascript,${encodeURIComponent(planted)}`);
  assert.equal(mutant.withHiddenAppAccess(spec('user'), plain).outputs.app_access, 'user');
  assert.equal(wizard.withHiddenAppAccess(spec('user'), plain).outputs.app_access, 'sp');
});
