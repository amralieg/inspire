import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { capStops } from '../src/tour.js';

const stops = (n) => Array.from({ length: n }, (_, i) => ({ anchor: ['todo', 'value', 'saved', 'settings', 'view', 'genie'][i] || `a${i}` }));

test('D-c20-03: a six-stop tour is cut to five and the genie stop is the one that goes', () => {
  const cut = capStops(stops(6), 5);
  assert.equal(cut.length, 5);
  assert.equal(cut.some((s) => s.anchor === 'genie'), false);
});

test('D-c20-03: a tour of five or fewer is left whole', () => {
  assert.equal(capStops(stops(5), 5).length, 5);
  assert.equal(capStops(stops(3), 5).length, 3);
});

test('D-c20-03: the tour is capped at five where it is built', () => {
  const src = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
  assert.match(readFileSync(join(src, 'Tour.jsx'), 'utf8'), /help \? Infinity : TOUR_MAX_STOPS\)/);
  assert.match(readFileSync(join(src, 'Tour.jsx'), 'utf8'), /export const TOUR_MAX_STOPS = 5;/);
});

test('D-c20-03 must-fail: an uncapped list would keep six stops', () => {
  assert.equal(stops(6).length, 6);
  assert.notEqual(capStops(stops(6), 5).length, stops(6).length);
});
