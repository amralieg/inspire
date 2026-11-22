import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashLink } from '../src/lib/runPages.js';

// The agent writes `<app>/#/review/<session>/<encodeURIComponent-style id>` (agent encodes with quote(id, safe='')).
test('the App resolves the same use case id the agent encodes, for ids with spaces or slashes', () => {
  for (const id of ['N01-U01', 'N01 U/01', 'a?b#c']) {
    const link = hashLink(`#/review/4242/${encodeURIComponent(id)}`);
    assert.equal(link.valid, true);
    assert.equal(link.sessionId, '4242');
    assert.equal(link.useCaseId, id);
  }
});
