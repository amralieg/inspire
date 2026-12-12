// REQ-AUD-07 (with REQ-504, REQ-568): the Results sections are two tabs, Use cases and Overview; links that name the old
// Business or Assets tab land on Overview, an unknown view lands on Use cases, and the default view carries no query.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RESULTS_VIEWS, viewOfSearch, searchWithView } from '../src/lib/resultsView.js';

test('REQ-AUD-07: the tab set is Use cases then Overview', () => {
  assert.deepEqual(RESULTS_VIEWS.map((v) => v.label), ['Use cases', 'Overview']);
});

test('REQ-AUD-07: old business and assets links land on Overview; unknown or empty lands on Use cases', () => {
  assert.equal(viewOfSearch('?view=business'), 'overview');
  assert.equal(viewOfSearch('?view=assets'), 'overview');
  assert.equal(viewOfSearch('?view=overview'), 'overview');
  assert.equal(viewOfSearch('?view=nope'), 'usecases');
  assert.equal(viewOfSearch(''), 'usecases');
});

test('REQ-AUD-07: picking the default view drops the query, another view sets it', () => {
  assert.equal(searchWithView('?view=overview', 'usecases'), '');
  assert.match(searchWithView('', 'overview'), /view=overview/);
});
