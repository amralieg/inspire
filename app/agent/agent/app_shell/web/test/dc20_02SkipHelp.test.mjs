// D-c20-02: Skip on "Make it yours" stores help=guide (Show me around), not visuals, so a person who skips still gets the guided tour.
// Runs the real onboarding.js, then a temp copy with the skip default broken: the same check must reject it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = (name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8');
const load = (code) => import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);

const skipKeepsTour = (on) => {
  assert.equal(on.ONBOARD_DEFAULTS.help, 'guide', 'Skip stores help=guide');
  assert.equal(on.helpAllowsTour(on.ONBOARD_DEFAULTS), true, 'a person who skips still gets the tour');
  assert.equal(on.onboardDue(on.ONBOARD_DEFAULTS, '', false), false, 'Skip is asked once');
};

test('D-c20-02 must-keep: the real Skip defaults keep the guided tour', async () => {
  skipKeepsTour(await load(src('onboarding.js')));
  assert.match(src('Onboarding.jsx'), /const skip = \(\) => onDone\(ONBOARD_DEFAULTS\)/, 'Skip stores the defaults');
});

test('D-c20-02 must-fail: a copy whose Skip default is visuals is caught', async () => {
  const code = src('onboarding.js');
  const from = "help: 'guide'";
  assert.ok(code.includes(from));
  const broken = await load(code.replace(from, "help: 'visuals'"));
  assert.throws(() => skipKeepsTour(broken));
});
