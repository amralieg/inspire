import test from 'node:test';
import assert from 'node:assert/strict';
import { RESULTS_VIEWS, showsValueMap, viewOfSearch } from '../src/lib/resultsView.js';

test('REQ-1551: Value Map is its own tab, reachable by link, and only that view shows the map', () => {
  assert.ok(RESULTS_VIEWS.some((v) => v.id === 'valuemap' && v.label === 'Value Map'));
  assert.equal(viewOfSearch('?view=valuemap'), 'valuemap');
  assert.equal(showsValueMap(viewOfSearch('?view=valuemap')), true);
  assert.equal(showsValueMap('overview'), false);
  assert.equal(showsValueMap(viewOfSearch('?view=business')), false);
});
