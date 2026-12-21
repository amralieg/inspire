// REQ-1170: the live walk of every MVP layout was blocked when the session-wide Build banner naming another use case failed the opened, built one.
import test from 'node:test'; import assert from 'node:assert/strict';
import { mvpPageData } from '../mvpChecks.mjs';

test('B05 REQ-1170: the session-wide banner naming another use case building does not fail the opened, built use case', () => {
  const body = 'Build summary / 1 MVP building now Answer Sales and Payment Questions / Recommend Next Product to Each Customer / score 5.3 / Open App / MVP READY WITH WARNINGS';
  const summary = '1 MVP building now Answer Sales and Payment Questions';
  assert.equal(mvpPageData({ summary, alerts: [], body, uc: 'Recommend Next Product to Each Customer' }).rag, 'PASS');
  // the banner names the opened use case itself, or no use case is given: still a failure
  assert.equal(mvpPageData({ summary, alerts: [], body, uc: 'Answer Sales and Payment Questions' }).rag, 'FAIL');
  assert.equal(mvpPageData({ summary, alerts: [], body }).rag, 'FAIL');
  // the opened use case has no card with Open App: still an empty shell
  assert.equal(mvpPageData({ summary, alerts: [], body: 'Build summary / ' + summary, uc: 'Recommend Next Product to Each Customer' }).rag, 'FAIL');
});

