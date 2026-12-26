import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// REQ-360 (Amr): Discover has no "I do not have data" choice. The sample-table way in is the wizard's "Try it on sample tables".
// Cheap source guard; the closing proof is the browser case in ui/installerCatalogs.ui.test.mjs ("the Discover launch page no longer offers ...").
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const NO_DATA_CHOICE = /I\s+(?:do\s+not|don['’]t)\s+have\s+data/i;
const DISCOVER_SCREENS = ['pages/LaunchPage.jsx', 'pages/ChoosePage.jsx', 'components/startWizard/StartWizard.jsx'];
const offersNoData = (source) => NO_DATA_CHOICE.test(source);
const WIZARD = 'components/startWizard/StartWizard.jsx';

test('REQ-360 must-fail: the real wizard source with its sample-tables label turned back into the old choice is caught', () => {
  const real = src(WIZARD);
  assert.match(real, /Try it on sample tables/, 'the label being replaced exists');
  assert.equal(offersNoData(real.replace('Try it on sample tables', "I don't have data")), true);
  assert.equal(offersNoData(real.replace('Try it on sample tables', 'I do not have data')), true);
});

test('REQ-360 must-keep: no Discover screen offers "I do not have data"; the wizard keeps the sample-tables way in', () => {
  for (const f of DISCOVER_SCREENS) assert.equal(offersNoData(src(f)), false, `${f} offers the no-data choice`);
  assert.match(src('pages/ChoosePage.jsx'), /onNoData=\{onNoData \?/, 'the wizard still receives the sample-tables callback');
});

test('REQ-360 must-fail: a planted "I don\'t have data" button on a Discover screen is caught', () => {
  assert.ok(NO_DATA_CHOICE.test(`${src('pages/LaunchPage.jsx')}<button>I don't have data</button>`));
  assert.ok(NO_DATA_CHOICE.test(`${src('pages/ChoosePage.jsx')}<button>I do not have data</button>`));
});

test('REQ-360 must-keep: no Discover screen offers "I do not have data"; the wizard keeps the sample-tables way in', () => {
  for (const f of DISCOVER_SCREENS) assert.equal(NO_DATA_CHOICE.test(src(f)), false, `${f} offers the no-data choice`);
  assert.match(src('components/startWizard/StartWizard.jsx'), /Try it on sample tables/);
  assert.match(src('pages/ChoosePage.jsx'), /onNoData=\{onNoData \?/, 'the wizard still receives the sample-tables callback');
});
