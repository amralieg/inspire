// c124g3 (REQ-481, REQ-025, REQ-594i): guards for the RC value rows. Each check names the bad input it must reject.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { valueChips, runMvpTotals } from '../src/lib/valueLedger.js';

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');
const disclaimer = JSON.parse(readFileSync(new URL('../../backend/lib/valueDisclaimer.json', import.meta.url), 'utf8'));
const wording = (text) => /estimat/i.test(text) && /not (a )?promis/i.test(text) && /validate/i.test(text);

test('REQ-594i: a value above 20M shows its real number, never a flat ceiling', () => {
  for (const [amount, text] of [[20e6, '$20M'], [90e6, '$90M'], [250e6, '$250M'], [1.2e9, '$1.2B']]) {
    assert.equal(valueChips([{ kind: 'money', unit: 'USD', amount }], 1).shown[0].text, text);
  }
  assert.notEqual(valueChips([{ kind: 'money', unit: 'USD', amount: 90e6 }], 1).shown[0].text, valueChips([{ kind: 'money', unit: 'USD', amount: 20e6 }], 1).shown[0].text, 'a capped display would make these equal');
  assert.doesNotMatch(src('lib/valueLedger.js'), /VALUE_DISPLAY_CAP|CASE_CEILING|20_?000_?000/);
  assert.doesNotMatch(readFileSync(new URL('../../backend/lib/valueReview.js', import.meta.url), 'utf8'), /CASE_CEILING\s*=/);
});

test('REQ-481: one shared disclaimer text and component, on every page that shows a value', () => {
  assert.ok(wording(disclaimer.full), 'full wording says estimated, not promised, to be validated');
  assert.ok(!wording('Value at stake: $5M'), 'the check rejects a page text with no disclaimer');
  for (const page of ['RunsPage', 'ResultsPage', 'ChoosePage', 'MonitorPage', 'ImplementPage']) {
    assert.match(src(`pages/${page}.jsx`), /import ValueDisclaimer from/, `${page} uses the shared component`);
  }
  assert.match(src('components/ValueDisclaimer.jsx'), /VALUE_DISCLAIMER/);
});

test('REQ-025: the run total at stake and saved across its MVPs comes from the server run totals and reaches the header', () => {
  const run = { at_stake: [{ kind: 'money', unit: 'USD', amount: 90e6 }], saved: [{ kind: 'money', unit: 'USD', amount: 4e6 }], mvps_measured: 3 };
  assert.deepEqual(runMvpTotals({ run }), { atStake: run.at_stake, saved: run.saved, mvps: 3 });
  assert.equal(runMvpTotals({ run: { ...run, mvps_measured: 0 } }), null, 'no measured MVP, no total');
  assert.equal(runMvpTotals(null), null);
  assert.deepEqual(runMvpTotals({ run: { mvps_measured: 1 } }).atStake, []);
  assert.match(src('components/results/RunHeader.jsx'), /runMvpTotals\(mvpValue\)[\s\S]*<ValueBadge atStake=\{mvpTotals\.atStake\}/);
  assert.match(src('pages/ResultsPage.jsx'), /mvpValue=\{runValue\}/);
});
