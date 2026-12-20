// REQ-1406 / REQ-671: a card reaches the live list the moment its event is written, mid-generation: no Use Cases stage end, no dedup, no final table.
import test from 'node:test';
import assert from 'node:assert/strict';
import { liveUseCasesOf } from '../src/lib/liveUseCases.js';

const step = (id, status, ucs, at) => ({ step_id: id, stage_name: 'Use Case Generation', step_name: `Use case ${id}`, status,
  result_json: { event_at: at, use_cases: ucs }, last_updated: at });

test('one streamed card shows while the stage is still running and the run has not ended', () => {
  const steps = [
    { step_id: 1, stage_name: 'Use Case Generation', step_name: 'Batch_1', status: 'started', result_json: {}, last_updated: '2026-12-16T00:28:01Z' },
    step(2, 'ended_success', [{ No: 'N01-U01', Name: 'Predict customer churn by segment' }], '2026-12-16T00:28:40Z'),
  ];
  const cards = liveUseCasesOf(steps);
  assert.equal(cards.length, 1);
  assert.equal(cards[0].Name, 'Predict customer churn by segment');
});

test('cards accumulate as later events arrive, none waits for the end of the batch', () => {
  const one = [step(2, 'ended_success', [{ No: 'N01-U01', Name: 'Predict customer churn by segment' }], '2026-12-16T00:28:40Z')];
  const two = [...one, step(3, 'ended_success', [{ No: 'N01-U02', Name: 'Forecast weekly demand per store' }], '2026-12-16T00:28:55Z')];
  assert.equal(liveUseCasesOf(one).length, 1);
  assert.equal(liveUseCasesOf(two).length, 2);
});
