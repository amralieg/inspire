import { test } from 'node:test';
import assert from 'node:assert/strict';
import { placeTour } from '../src/tour.js';

test('wuae5: the card is placed inside the visible part of a page scrolled sideways, never off its left edge', () => {
  const view = { width: 390, height: 700, left: 200, top: 0 };   // the visible screen starts 200 px into the fixed layer
  const spot = placeTour({ left: 210, top: 100, width: 60, height: 40 }, { width: 316, height: 160 }, view);
  assert.ok(spot.left >= view.left, `card at ${spot.left} is left of the visible edge ${view.left}`);
  assert.ok(spot.left + 316 <= view.left + view.width, 'card runs past the visible right edge');
  const rtl = placeTour({ left: 210, top: 100, width: 60, height: 40 }, { width: 316, height: 160 }, view, 'rtl');
  assert.ok(rtl.left >= view.left && rtl.left + 316 <= view.left + view.width);
});

test('wuae5: without an offset the placement is unchanged', () => {
  const spot = placeTour({ left: 10, top: 100, width: 60, height: 40 }, { width: 316, height: 160 }, { width: 390, height: 700 });
  assert.ok(spot.left >= 0 && spot.left + 316 <= 390);
});
