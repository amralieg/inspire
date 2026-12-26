import test from 'node:test';
import assert from 'node:assert/strict';
import { fitTip, PAD } from '../src/lib/tipFit.js';

const wide = (s) => [...s].reduce((n, c) => n + (c === 'W' || c === 'M' ? 11 : c === 'i' || c === 'l' ? 3 : 7), 0);

test('REQ-1123: tooltip width follows the measured text, not a per-character guess', () => {
  const w = fitTip('WWWWWWWWWW', wide, 792).width;
  const n = fitTip('iiiiiiiiii', wide, 792).width;
  assert.equal(w, wide('WWWWWWWWWW') + PAD);
  assert.equal(n, wide('iiiiiiiiii') + PAD);
  assert.ok(w > 10 * 6.4 + PAD, 'wide glyphs get a box wider than the 6.4 px guess');
});

test('REQ-1123: a label longer than the plot is cut with an ellipsis and still fits its box', () => {
  const r = fitTip('M'.repeat(200), wide, 400);
  assert.ok(r.text.endsWith('…'));
  assert.ok(wide(r.text) + PAD <= 400 && r.width <= 400);
});

test('REQ-1123: a short label is kept whole', () => {
  assert.equal(fitTip('Churn, $1M a year', wide, 792).text, 'Churn, $1M a year');
});

test('REQ-1123: the value map tooltip is sized by fitTip, with no character-count estimate left', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/components/results/ValueMap.jsx', import.meta.url), 'utf8');
  assert.match(src, /fitTip\(/);
  assert.doesNotMatch(src, /\.length \* 6\.4/);
});
