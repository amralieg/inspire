// REQ-610 B: the average Inspire score of a run, one formula. Runs the real runAverageScore.
// Must-fail (a wrong average or a blank used as 0): scores 8 and 6 average 7; an unscored use case is left out. Must-keep: the server's figure wins.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runAverageScore } from '../src/lib/reviewFigures.js';
import { inspireScoreFromUc } from '../src/lib/useCaseFields.js';

test('REQ-610 B: the run average is the mean of the scored use cases, unscored ones left out', () => {
  const ucs = [{ 'Inspire Score': 8 }, { 'Inspire Score': 6 }, {}];
  const scores = ucs.map(inspireScoreFromUc).filter((n) => n != null);
  assert.ok(scores.length >= 2, 'the score field name the app reads is used');
  const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
  assert.equal(runAverageScore(null, ucs), mean);
  assert.equal(runAverageScore(null, []), null, 'no use case, no average');
});

test('REQ-610 B: the server average of the whole run wins over the use cases in hand', () => {
  assert.equal(runAverageScore({ avg_inspire_score: 7.25 }, [{ 'Inspire Score': 1 }]), 7.25);
  assert.equal(runAverageScore({ avg_inspire_score: null }, []), null);
});

test('REQ-610 D: the Domain a use case is sorted by is the one its card shows, whichever key carries it', async () => {
  const { domainOfUc } = await import('../src/lib/reviewFigures.js');
  assert.equal(domainOfUc({ _domain: ' Sales ' }), 'Sales');
  assert.equal(domainOfUc({ 'Business Domain': 'Ops' }), 'Ops');
  assert.equal(domainOfUc({ domain: 'Risk' }), 'Risk');
  assert.equal(domainOfUc({}), '');
});
