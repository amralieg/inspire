// REQ-516-note (Amr: "I would like the value to be the one in red and inspire score just choose another color, or maybe leave it uncolored"; A7 approved).
// PRESENT: metricStyle is the one source the Review row's ValueBox and InspireScoreBadge read; the value is red, the score is a non-red colour.
// The check is a function so the planted must-fail cases prove it can fail.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { metricStyle, METRIC_HEX } from '../src/lib/metricStyle.js';

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');
const isRed = (cls) => /red/.test(cls);
const hueRed = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return r > 150 && g < 100 && b < 100; };

function assertValueRedScoreNot(style, hex) {
  assert.ok(isRed(style('value').box), 'the value box is red');
  assert.ok(hueRed(hex.value), 'the exported value colour is red');
  assert.ok(!isRed(style('score').box) && !isRed(style('score').fg), 'the score box is not red');
  assert.ok(!hueRed(hex.score), 'the exported score colour is not red');
  assert.notEqual(style('score').box, style('value').box, 'two different colours');
}

test('must-keep: value is red, score is another colour', () => assertValueRedScoreNot(metricStyle, METRIC_HEX));

test('must-keep: the Review row components read that style, not their own colours', () => {
  assert.match(src('components/ValueBox.jsx'), /metricStyle\('value'\)\.box/);
  assert.match(src('components/InspireScoreBadge.jsx'), /metricStyle\('score'\)\.box/);
  assert.match(src('components/results/UseCaseRow.jsx'), /<InspireScoreBadge row[\s\S]*<ValueBox inset/);
});

test('must-fail: planted red score, uncoloured value, or swapped hexes are caught', () => {
  const swapped = (m) => ({ value: metricStyle('score'), score: metricStyle('value') })[m];
  assert.throws(() => assertValueRedScoreNot(swapped, METRIC_HEX));
  assert.throws(() => assertValueRedScoreNot(metricStyle, { ...METRIC_HEX, score: METRIC_HEX.value }));
  assert.throws(() => assertValueRedScoreNot((m) => (m === 'value' ? { box: '', fg: '' } : metricStyle(m)), METRIC_HEX));
});
