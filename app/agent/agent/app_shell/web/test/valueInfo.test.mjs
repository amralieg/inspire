// REQ-594m: the App shows an info icon with the three disclaimers beside the headline currency value and the team total.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VALUE_DISCLAIMER_POINTS } from '../src/valueDisclaimer.js';

const text = JSON.parse(readFileSync(new URL('../src/valueDisclaimer.json', import.meta.url), 'utf8'));
const src = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');

test('the points are the three sentences of the one JSON file', () => {
  assert.deepEqual(VALUE_DISCLAIMER_POINTS, [text.full, text.overlap, text.realised]);
});

test('the info button is named and described by the text; the headline currency KPI and the team total render it', () => {
  const info = src('ValueInfo.jsx');
  assert.match(info, /aria-label="About this value"/);
  assert.match(info, /aria-describedby=\{id\}/);
  assert.match(src('Kpis.jsx'), /kpi\.format === 'currency' && <ValueInfo \/>/);
  assert.match(src('ValueCounter.jsx'), /<ValueInfo \/>/);
});
