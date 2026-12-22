import test from 'node:test';
import assert from 'node:assert/strict';
import { viewOfSearch } from '../src/lib/resultsView.js';

test('REQ-1551 a link spelling the Value Map tab another way lands on it', () => {
  for (const q of ['?view=valuemap', '?view=value-map', '?view=value_map', '?view=map']) assert.equal(viewOfSearch(q), 'valuemap', q);
  assert.equal(viewOfSearch('?view=business'), 'overview');
  assert.equal(viewOfSearch('?view=nope'), 'usecases');
});
