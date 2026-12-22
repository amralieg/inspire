import test from 'node:test';
import assert from 'node:assert/strict';
import { storyOf } from '../src/lib/valueStory.js';
import { plainStory, bannedIn, longSentences } from '../src/lib/plainValue.js';

const args = (extra = {}) => ({ useCase: 'Flag risky transactions', noun: 'transaction', currency: 'USD', drivers: [], economics: { build_cost: 100000, run_cost_per_year: 20000 },
  projection: { years: [{ likely: 1200000 }], net_3y: 2400000, gross_3y: 2900000, payback_months: 9 }, ...extra });
const textOf = (s) => [s.headline, ...s.lines.map((l) => l.text)].join(' ');

test('REQ-1540: the value story the page shows has no banned term and no sentence over 20 words', () => {
  for (const a of [args(), args({ projection: { years: [{ likely: 5 }], net_3y: 1, gross_3y: 9, gross_only: true } }), args({ economics: {} }), args({ projection: null })]) {
    const shown = textOf(plainStory(storyOf(a)));
    assert.deepEqual(bannedIn(shown), [], shown);
    assert.deepEqual(longSentences(shown), [], shown);
  }
});

test('REQ-1540: must-keep, the numbers, line labels and the dollar figures are unchanged', () => {
  const told = storyOf(args());
  const shown = plainStory(told);
  assert.deepEqual(shown.lines.map((l) => l.label), told.lines.map((l) => l.label));
  assert.match(textOf(shown), /\$1\.2M/);
  assert.ok(bannedIn(textOf(told)).length > 0, 'the raw story still has the jargon, so the swap is what removes it');
});
