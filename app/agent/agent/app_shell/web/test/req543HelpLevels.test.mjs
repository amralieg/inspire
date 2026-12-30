import { test } from 'node:test';
import assert from 'node:assert/strict';
import { helpShows, cleanHelp } from '../src/onboarding.js';

test('REQ-543 Just the visuals draws the question and the chart only', () => {
  assert.deepEqual(helpShows({ help: 'visuals' }), { line: false, terms: false });
});

test("REQ-543 I'm an expert keeps the answer line and drops the term explainers", () => {
  assert.deepEqual(helpShows({ help: 'expert' }), { line: true, terms: false });
});

test('REQ-543 Show me around, an unanswered person and no prefs keep every part', () => {
  for (const p of [{ help: 'guide' }, {}, undefined, null]) assert.deepEqual(helpShows(p), { line: true, terms: true });
  assert.equal(cleanHelp('visuals'), 'visuals');
});
