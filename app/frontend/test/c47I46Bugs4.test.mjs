// C47-CUJ-A-L-QBAR (REQ-165, walk A34): Monitor and Review show one quality-bar count, rendered from the run data; a stored count
// (older wording, stale figure) never reaches the screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runOutcomeOf } from '../src/lib/runOutcome.js';
import { qualityBarCountText } from '../src/lib/qualityBarWording.js';

test('C47-CUJ-A-L-QBAR: a stored "of 1" count in the run message never reaches the outcome, the count comes from found and meets', () => {
  const outcome = runOutcomeOf({ run_status: 'warning', run_message: 'Completed: 0 of 1 use cases meet your Good bar; 2 tables have no rows yet: a, b',
    quality_bar: { mode: 'Good', found: 21, meets: 8, message: '0 of 1 use cases meet your Good bar' } });
  assert.equal(outcome.found, 21);
  assert.equal(outcome.meets, 8);
  assert.equal(outcome.barMessage, '');
  assert.doesNotMatch(outcome.message, /0 of 1/);
  assert.equal(qualityBarCountText(outcome.found, outcome.meets, outcome.mode), '8 of 21 use cases meet your Good bar');
});
