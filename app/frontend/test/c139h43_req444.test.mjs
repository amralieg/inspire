// REQ-444: the Results page lands on Use cases by default; Business and Assets live under Overview. Must-keep on the real module, must-fail on a planted stub.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as real from '../src/lib/resultsView.js';

function check(m) {
  assert.equal(m.viewOfSearch(''), 'usecases', 'the page does not land on Use cases');
  assert.equal(m.viewOfSearch('?view=nonsense'), 'usecases', 'an unknown view does not fall back to Use cases');
  assert.equal(m.viewOfSearch('?view=business'), 'overview', 'the old business link is lost');
  assert.equal(m.viewOfSearch('?view=assets'), 'overview', 'the old assets link is lost');
  assert.equal(m.searchWithView('', 'usecases'), '', 'the default view leaves ?view= behind');
  assert.equal(m.viewOfSearch(m.searchWithView('', 'overview')), 'overview', 'the view does not survive in the URL');
}

test('REQ-444 must-keep: the real views land on Use cases and keep the view in the URL', () => check(real));

test('REQ-444 must-fail: a page that lands on Overview, or drops old links, is caught', () => {
  assert.throws(() => check({ ...real, viewOfSearch: (s) => (new URLSearchParams(s).get('view') || 'overview') }), /does not land on Use cases/);
  assert.throws(() => check({ ...real, viewOfSearch: (s) => real.viewOfSearch(s) === 'overview' && /business|assets/.test(s) ? 'usecases' : real.viewOfSearch(s) }), /old (business|assets) link/);
});
