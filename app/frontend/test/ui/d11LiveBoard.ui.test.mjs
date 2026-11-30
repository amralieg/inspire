import test from 'node:test';
import assert from 'node:assert/strict';

const load = async () => {
  const mod = await import('../../src/lib/liveUseCases.js');
  assert.equal(typeof mod.liveUseCasesOf, 'function', 'liveUseCasesOf missing');
  return mod;
};
const step = (step_id, event_at, rj) => ({ step_id, last_updated: event_at, result_json: { event_at, ...rj } });
const uc = (id, name, extra = {}) => ({ id, name, business_domain: 'Ops', ...extra });

test('T-591-UI-01 interleaved rows of 2 plans with overlapping step_id render each id once, in event_at order', async () => {
  const { liveUseCasesOf } = await load();
  const steps = [
    step(1, '2026-11-29T01:00:03.000Z', { use_cases: [uc('AI02-001', 'Predict churn risk')] }),
    step(1, '2026-11-29T01:00:01.000Z', { use_cases: [uc('AI01-001', 'Predict churn risk')] }),
    step(2, '2026-11-29T01:00:04.000Z', { use_cases: [uc('AI02-002', 'Forecast demand peaks')] }),
    step(2, '2026-11-29T01:00:02.000Z', { use_cases: [uc('AI01-002', 'Forecast demand peaks')] }),
  ];
  const out = liveUseCasesOf(steps);
  assert.deepEqual(out.map((u) => u.No), ['AI01-001', 'AI01-002', 'AI02-001', 'AI02-002']);
});

test('T-591-UI-01 same id seen twice stays one card', async () => {
  const { liveUseCasesOf } = await load();
  const out = liveUseCasesOf([
    step(1, '2026-11-29T01:00:01.000Z', { use_cases: [uc('AI01-001', 'Predict churn risk')] }),
    step(2, '2026-11-29T01:00:02.000Z', { use_cases: [uc('AI01-001', 'Predict churn risk')] }),
  ]);
  assert.equal(out.length, 1);
});

test('T-591-UI-01 a later scored row updates its card in place, keeping its position', async () => {
  const { liveUseCasesOf } = await load();
  const out = liveUseCasesOf([
    step(1, '2026-11-29T01:00:01.000Z', { use_cases: [uc('AI01-001', 'Predict churn risk')] }),
    step(2, '2026-11-29T01:00:02.000Z', { use_cases: [uc('AI01-002', 'Forecast demand peaks')] }),
    step(3, '2026-11-29T01:00:09.000Z', { scored_use_cases: [{ id: 'AI01-001', name: 'Predict churn risk', priority: 'High', quality: '88' }] }),
  ]);
  assert.deepEqual(out.map((u) => u.No), ['AI01-001', 'AI01-002']);
  assert.equal(out[0].Priority, 'High');
  assert.equal(out[0].Quality, '88');
});

test('T-591-UI-01 a one-use-case-per-row stream of 5 rows renders 5 cards', async () => {
  const { liveUseCasesOf } = await load();
  const names = ['Predict churn risk', 'Forecast demand peaks', 'Detect billing anomalies', 'Route field crews', 'Score supplier health'];
  const out = liveUseCasesOf(names.map((n, i) => step(i + 1, `2026-11-29T01:00:0${i}.000Z`, { use_cases: [uc(`AI01-00${i + 1}`, n)] })));
  assert.equal(out.length, 5);
});

test('REQ-593 C5 cards the dedup removed leave the live list once dedupFinished is true', async () => {
  const { liveUseCasesOf, dedupFinished } = await load();
  const cards = [
    step(1, '2026-11-29T01:00:01.000Z', { use_cases: [uc('AI01-001', 'Optimize Property Base Pricing'), uc('AI01-002', 'Optimize Property Base Price by Market'), uc('AI01-003', 'Segment Properties by Guest Capacity Profile')] }),
  ];
  assert.equal(liveUseCasesOf(cards).length, 3, 'before dedup every streamed card stays');
  const done = [...cards, { stage_name: 'Review', step_name: 'Use Cases Review', status: 'ended_success', last_updated: '2026-11-29T01:00:09.000Z',
    result_json: { event_at: '2026-11-29T01:00:09.000Z', final_use_cases: [{ id: 'AI01-002', name: 'Optimize Property Base Price by Market' }, { id: 'AI01-003', name: 'Segment Properties by Guest Capacity Profile' }] } }];
  assert.equal(dedupFinished(done), true);
  assert.deepEqual(liveUseCasesOf(done).map((u) => u.No), ['AI01-002', 'AI01-003']);
});
