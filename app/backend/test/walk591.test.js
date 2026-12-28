'use strict';
// REQ-591 / T-591: the walker decides "the run is still working" from the "Arriving now" board heading, not from words in the page body.
// Must-fail on the base: walk591.mjs scanned the whole body for Completed|Run complete|Finished and failed a live run whose step text said "Completed".
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('T-591: a live board (Arriving now section present) is not reported finished; a completed board is', async () => {
  const { runFinishedFailure, LIVE_SECTION } = await import('../../scripts/live_walk/walk591Verdict.mjs');
  assert.equal(runFinishedFailure(1), null);
  assert.match(runFinishedFailure(0), /already finished/);
  assert.equal(LIVE_SECTION, 'section[aria-label="Arriving now"]');
});

test('T-591: the walker no longer scans the page body text for finished words, and the section label is the one the board renders', () => {
  const walk = fs.readFileSync(path.join(__dirname, '../../scripts/live_walk/walk591.mjs'), 'utf8');
  for (const f of ['walk591.mjs', 'walkc104w51.mjs']) assert.doesNotMatch(fs.readFileSync(path.join(__dirname, '../../scripts/live_walk', f), 'utf8'), /Completed\|Run complete\|Finished/);
  const board = fs.readFileSync(path.join(__dirname, '../../frontend/src/components/monitor/ArrivingNow.jsx'), 'utf8');
  assert.match(board, /finalCount != null \? 'Use cases' : 'Arriving now'/);
});
