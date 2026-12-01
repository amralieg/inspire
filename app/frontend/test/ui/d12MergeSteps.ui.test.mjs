import test from 'node:test';
import assert from 'node:assert/strict';

const load = async () => {
  const mod = await import('../../src/lib/monitorState.js');
  assert.equal(typeof mod.mergeSteps, 'function', 'mergeSteps missing');
  return mod;
};
const row = (step_id, at, rj = {}, status = 'completed', event_id) => ({ step_id, status, ...(event_id ? { event_id } : {}), last_updated: at, result_json: { event_at: at, ...rj } });

test('T-591-UI-01 two plans with overlapping step_id keep every row (event_id column identity)', async () => {
  const { mergeSteps } = await load();
  const a = row(1, '2026-11-29T01:00:01.000Z', {}, 'completed', 'e-a1');
  const b = row(1, '2026-11-29T01:00:02.000Z', {}, 'completed', 'e-b1');
  const out = mergeSteps(mergeSteps([], [a]), [b]);
  assert.equal(out.length, 2, 'row of plan B overwrote the row of plan A');
});

test('T-591-UI-01 identity falls back to step_id + plan_id', async () => {
  const { mergeSteps } = await load();
  const p = mergeSteps([], [row(1, '2026-11-29T01:00:01.000Z', { plan_id: 'p1' }), row(1, '2026-11-29T01:00:02.000Z', { plan_id: 'p2' })]);
  assert.equal(p.length, 2, 'plan_id ignored');
  const both = mergeSteps([], [row(1, '2026-11-29T01:00:01.000Z', { plan_id: 'p1' }, 'completed', 'e1'), row(1, '2026-11-29T01:00:02.000Z', { plan_id: 'p1' }, 'completed', 'e2')]);
  assert.equal(both.length, 2, 'event_id column must win over step_id + plan_id');
});

test('T-591-UI-01 rows with no marker still collapse by step_id (today behaviour)', async () => {
  const { mergeSteps } = await load();
  const out = mergeSteps([], [row(1, '2026-11-29T01:00:01.000Z'), row(1, '2026-11-29T01:00:02.000Z')]);
  assert.equal(out.length, 1);
});

test('T-591-UI-01 the same row re-polled with a newer status replaces itself', async () => {
  const { mergeSteps } = await load();
  const running = row(1, '2026-11-29T01:00:01.000Z', { plan_id: 'p1' }, 'running', 'e1');
  const done = row(1, '2026-11-29T01:00:01.000Z', { plan_id: 'p1' }, 'completed', 'e1');
  const out = mergeSteps(mergeSteps([], [running]), [done]);
  assert.equal(out.length, 1);
  assert.equal(out[0].status, 'completed');
});

test('T-591-UI-01 an overlap re-read of already merged rows adds no duplicates', async () => {
  const { mergeSteps } = await load();
  const a = row(1, '2026-11-29T01:00:01.000Z', {}, 'completed', 'e-a1');
  const b = row(1, '2026-11-29T01:00:02.000Z', {}, 'completed', 'e-b1');
  const first = mergeSteps([], [a, b]);
  assert.equal(mergeSteps(first, [a, b]).length, 2);
});

test('T-591-UI-01 a start row and its skipped or ended row (different event_id, same step_id) are one step, never No end recorded', async () => {
  const { mergeSteps } = await load();
  for (const end of ['skipped', 'completed', 'failed']) {
    const start = row(7, '2026-11-30T10:00:01.000Z', { plan_id: 'p1' }, 'running', 'e-start');
    const done = row(7, '2026-11-30T10:00:02.000Z', { plan_id: 'p1' }, end, 'e-end');
    for (const out of [mergeSteps(mergeSteps([], [start]), [done]), mergeSteps([], [done, start])]) {
      assert.equal(out.length, 1, `${end}: start row stayed open next to its end row`);
      assert.equal(out[0].status, end);
    }
  }
});
