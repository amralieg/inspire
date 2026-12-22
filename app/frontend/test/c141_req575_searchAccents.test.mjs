import test from 'node:test';
import assert from 'node:assert/strict';
import { runSearchHit } from '../src/lib/reviewFigures.js';

test('REQ-575: searching runs and use cases ignores accents and case, both ways', () => {
  assert.equal(runSearchHit('Café Resumé', [], 'cafe resume').match, true);
  assert.deepEqual(runSearchHit('Retail', ['Réduire le churn', 'Stock'], 'reduire').titles, ['Réduire le churn']);
  assert.equal(runSearchHit('Cafe', [], 'café').match, true);
  assert.equal(runSearchHit('Retail', ['Stock'], 'zzz').match, false);
  assert.equal(runSearchHit('Retail', ['Stock'], '').match, true);
});
