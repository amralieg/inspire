// REQ-E2E-01 (C77-MVP-WIZARD-STALL): the MVP walk must look for the wizard's real final button (BUILD_IT_LABEL), not the dialog title (START_MVP_LABEL).
import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { BUILD_IT_LABEL, START_MVP_LABEL } from '../../../frontend/src/lib/implementWizard.js';
const src = readFileSync(new URL('../mvp.mjs', import.meta.url), 'utf8');
const finalRe = (() => { const m = src.match(/const FINAL_BUTTON = (\/.*\/);/); assert.ok(m, 'mvp.mjs declares FINAL_BUTTON'); return eval(m[1]); })();
test('the walk final-button pattern matches the wizard final button', () => assert.match(BUILD_IT_LABEL, finalRe));
test('the walk does not wait for a dialog button named like the dialog title', () => {
  assert.doesNotMatch(src, /dlg\.getByRole\('button', \{ name: \/Start Use Case MVP\/ \}\)/);
  assert.ok(START_MVP_LABEL);
});
test('the walk starts a failed row ("Rebuild MVP") and only Open MVP ends the wait', () => {
  const m = src.match(/const START_BUTTON = (\/.*\/\w*);/); assert.ok(m, 'mvp.mjs declares START_BUTTON');
  const re = eval(m[1]);
  assert.match('Build MVP', re); assert.match('Rebuild MVP', re); assert.doesNotMatch('Open MVP', re);
  assert.doesNotMatch(src, /if \(\/Open MVP\|Rebuild MVP\/\.test\(label\)\) break;/);
});
// REQ-091: --no-app must fail loudly when the wizard has no App checkbox (the App card is locked on, REQ-514), never silently build with an App.
import { OPTIONAL_OUTPUTS } from '../../../frontend/src/lib/implementWizard.js';
test('--no-app throws when the App card cannot be unticked, and the App is not an optional output', () => {
  assert.ok(!OPTIONAL_OUTPUTS.includes('app'), 'App is always built, so [data-output-card=app] never exists');
  assert.match(src, /if \(a\['no-app'\] && !meta\.appUnticked\) throw new Error/);
});
