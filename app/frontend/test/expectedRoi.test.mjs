import test from 'node:test';
import assert from 'node:assert/strict';
import { expectedRoiText } from '../src/lib/expectedRoi.js';

test('REQ-611: Expected ROI shows the 3-year percentage and names what it leaves out', () => {
  const t = expectedRoiText({ roi_3y: 4, n: 2, excluded: { below_bar: 1, no_cost: 0, other_currency: 0 } });
  assert.equal(t.headline, '400%');
  assert.match(t.note, /3 years, on 2 use cases that meet the quality bar/);
  assert.match(t.note, /Left out: 1 use case below the quality bar\./);
});

test('REQ-611: with no cost entered the box says so instead of a percentage', () => {
  const t = expectedRoiText({ roi_3y: null, n: 0, excluded: { below_bar: 0, no_cost: 3, other_currency: 0 }, reason: 'No build or run cost is entered.' });
  assert.equal(t.headline, 'No cost entered');
  assert.match(t.note, /No build or run cost is entered\. Left out: 3 use cases with no cost entered\./);
  assert.equal(expectedRoiText(null), null);
});
