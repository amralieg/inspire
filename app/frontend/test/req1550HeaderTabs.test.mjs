import test from 'node:test';
import assert from 'node:assert/strict';
import { RESULTS_VIEWS, tabsInHeader } from '../src/lib/resultsView.js';

test('REQ-1550: Use cases and Overview tabs sit in the run header for a loaded, non-embedded run', () => {
  assert.equal(tabsInHeader(false, { id: 1 }), true);
  assert.equal(tabsInHeader(true, { id: 1 }), false);
  assert.equal(tabsInHeader(false, null), false);
  assert.deepEqual(RESULTS_VIEWS.slice(0, 2).map((v) => v.label), ['Use cases', 'Overview']);
});
