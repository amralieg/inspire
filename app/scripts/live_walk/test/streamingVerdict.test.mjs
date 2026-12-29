import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { streamingVerdict } from '../walk591Verdict.mjs';

test('REQ-671: a streaming check is graded on timing and run state, not on the board saying Arriving now', () => {
  assert.equal(streamingVerdict({ firstCardSeconds: 42, runStillRunningAtFirstCard: true }).colour, 'GREEN');
  const late = streamingVerdict({ firstCardSeconds: 420, runStillRunningAtFirstCard: true }, { budgetSeconds: 300 });
  assert.equal(late.colour, 'AMBER');
  assert.match(late.why, /420s.*300s/);
});

test('REQ-671: a card that appears only once the run is finished, or never, is AMBER; a failed launch is RED', () => {
  assert.equal(streamingVerdict({ firstCardSeconds: 10, runStillRunningAtFirstCard: false }).colour, 'AMBER');
  assert.equal(streamingVerdict({ firstCardSeconds: 10, runStillRunningAtFirstCard: null }).colour, 'AMBER');
  assert.equal(streamingVerdict({ firstCardSeconds: null, runStillRunningAtFirstCard: null }).colour, 'AMBER');
  assert.equal(streamingVerdict({ error: 'no monitor URL after Start' }).colour, 'RED');
});

test('REQ-671: the live walk puts the verdict in its evidence', () => {
  assert.match(readFileSync(new URL('../walkc104w51.mjs', import.meta.url), 'utf8'), /r\.verdict = streamingVerdict\(r\)/);
});
