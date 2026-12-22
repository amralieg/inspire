import test from 'node:test';
import assert from 'node:assert/strict';
import { viewOfSearch } from '../src/lib/resultsView.js';

test('REQ-444: a shared link names its view in any letter case and still lands on it', () => {
  assert.equal(viewOfSearch('?view=Overview'), 'overview');
  assert.equal(viewOfSearch('?view=VALUEMAP'), 'valuemap');
  assert.equal(viewOfSearch('?view=Assets'), 'overview');
});

test('REQ-444: no view, or an unknown one, lands on Use cases', () => {
  assert.equal(viewOfSearch(''), 'usecases');
  assert.equal(viewOfSearch('?view=nope'), 'usecases');
});
