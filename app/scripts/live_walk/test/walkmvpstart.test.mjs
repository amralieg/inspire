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
test('wkx3r4: the walk dialog locator is the topmost visible dialog, so a stacked Permission Required dialog is not a strict-mode error', () => {
  assert.match(src, /const dlg = page\.locator\('\[role=dialog\]:visible'\)\.last\(\);/);
  assert.doesNotMatch(src, /const dlg = page\.locator\('\[role=dialog\]'\);/);
});
test('wkx3r4: --pick-schema picks the existing-schema place the wizard offers', () => {
  assert.match(src, /a\['pick-schema'\]/);
  assert.match(src, /Pick a catalog and schema/);
});
test('wkx3r8: the wizard row records a per-click stall trace so a stuck step shows why', () => {
  assert.match(src, /meta\.wizardTrace/);
  assert.match(src, /nextDisabled/);
});
// p1481r8: the final step shows "Checking access..." for seconds; the walk must wait for the final button before declaring it unreachable.
test('p1481r8: the walk waits for the final button after the access check instead of failing on the first look', () => {
  const i = src.indexOf("await start.first().waitFor({ state: 'visible'");
  const j = src.indexOf("throw new Error('never reached the final Build it Now button')");
  assert.ok(i > 0 && j > i, 'waitFor on the final button precedes the never-reached throw');
});
// p1481r10: the wizard's suggested free App name can itself be taken; the walk must keep taking the offered name (loop), not click once.
test('p1481r10: the walk keeps taking the wizard-offered free App name until none is offered', () => {
  assert.match(src, /for \(let f = 0; f < 10 && \(await freeName\.count\(\)\); f\+\+\) \{ await freeName\.click\(\)/);
  assert.doesNotMatch(src, /if \(await freeName\.count\(\)\) \{ await freeName\.click/);
});
// p1481r12: the next free name is offered only after the page's async name check (seconds); the loop must wait for the offered link after each click, or it stops at one click (r10 run: B03 timed out on '-2' taken, '-7' offered).
test('p1481r12: after taking an offered App name the walk waits for the next offered name before deciding none is offered', () => {
  assert.match(src, /meta\.usedFreeAppName = \(meta\.usedFreeAppName \|\| 0\) \+ 1; await page\.waitForTimeout\(2500\); await freeName\.waitFor\(\{ state: 'visible'/);
});
