// REQ-263: the Grouping walk found the Start Use Case MVP dialog open but matched it case-sensitively against the CSS-uppercased
// label (DOM text is "Start Use Case MVP with Genie"), so every run died with "locator.waitFor: Timeout". It must match with /i and
// choose Advanced MVP build settings on step 1, the only path that shows the Data groups step.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const walk = fs.readFileSync(path.join(root, 'scripts/live_walk/walk263.mjs'), 'utf8');
const wizard = fs.readFileSync(path.join(root, 'frontend/src/lib/implementWizard.js'), 'utf8');

test('walk263 dialog locator matches the real label case-insensitively', () => {
  const m = walk.match(/hasText: (\/START USE CASE MVP\/(\w*))/);
  assert.ok(m, 'dialog filter present');
  const re = new RegExp('START USE CASE MVP', m[2]);
  const label = wizard.match(/START_MVP_LABEL = '([^']+)'/)[1];
  assert.match(label, re);
});

test('walk263 picks Advanced MVP build settings on the How to build step', () => {
  assert.match(walk, /Advanced MVP build settings/);
});

test('walk263 waits for the Advanced radio before stepping, so the Data groups step exists', () => {
  assert.match(walk, /advFirst\.waitFor\(\{ state: 'visible'/);
  assert.match(walk, /r\.advancedChecked = await advFirst\.isChecked\(\)/);
});

// REQ-263: with the First run step on, the wizard shows Data groups inside data-scope-step=first_run (ImplementWizard.jsx), so the walk
// that only looked for data-scope-step=grouping stepped to Review and recorded reachedGrouping=false (runs 662324362040349, 759329496384207).
test('walk263 finds the Data groups text in the first_run step as well as the grouping step', () => {
  assert.match(walk, /data-scope-step=grouping\], \[data-scope-step=first_run\]/);
  assert.doesNotMatch(walk, /locator\('\[data-scope-step=grouping\]'\)/);
});

// REQ-263: the row needs the served asset hash to match the build; the walk records the served /assets/ files.
test('walk263 records the served asset files so the build hash can be compared', () => {
  assert.match(walk, /rep\.servedAssets = await page\.evaluate/);
});
