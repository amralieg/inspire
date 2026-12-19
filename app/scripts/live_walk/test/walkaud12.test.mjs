// REQ-AUD-12: the walk must open a route the app really has. `#/results/<id>` is not a route (the app sent the walk to #/home), `#/review/<id>` opens the Results tab.
import test from 'node:test'; import assert from 'node:assert/strict';
import { spec } from '../walkaud12.mjs';
import { hashLink, REVIEW_TAB } from '../../../frontend/src/lib/runPages.js';

test('walkaud12 opens a real Results route', () => {
  const link = hashLink(spec.route({ session: '6669818193324296965' }).replace(/^\/?/, ''));
  assert.ok(link, 'the route is not a known app hash');
  assert.equal(link.page, REVIEW_TAB);
  assert.equal(link.sessionId, '6669818193324296965');
  assert.equal(link.valid, true);
});
