// c49 422flood: when a run's source tables are gone, the first case-plan 422 coded source_missing stops the per-row calls (no flood of 422s).
import test from 'node:test';
import assert from 'node:assert/strict';
import { VALUE_BULK_WORKERS, runBulk, valueWorker } from '../../src/lib/valueBulk.js';

const items = Array.from({ length: 30 }, (_, i) => ({ id: `U${i}`, table: 'c.s.t' }));
const gone = () => Object.assign(new Error('go/inspire found no pricelist record in c.s.pricelists_daily to plan a value on.'), { status: 422, body: { code: 'source_missing' } });
const run = (post) => {
  const save = async (id, table, answers) => ({ yearly: { total: { unit: 'USD', amount: 1 } }, answers });
  return runBulk({ items, worker: valueWorker({ apiPostJson: post, inspireDatabase: 'c.s', warehouseId: 'w', sessionId: 1, save }) });
};

test('source gone: the first coded 422 stops the per-row case-plan calls', async () => {
  let calls = 0;
  const rows = await run(async (route) => { if (route.endsWith('/case-plan')) { calls += 1; throw gone(); } return {}; });
  assert.ok(calls <= VALUE_BULK_WORKERS, `case-plan requests: ${calls}`);
  assert.equal(rows.length, 30);
  assert.ok(rows.every((r) => r.state === 'stopped' && r.gone), 'every row stops and carries the one source-gone flag');
});

test('control: case-plan answers 200, every row still plans', async () => {
  let calls = 0;
  const plan = { model: 'm', drivers: [{ id: 'revenue_uplift' }], review: null };
  const rows = await run(async (route) => { if (route.endsWith('/case-plan')) { calls += 1; return { plan }; } return { yearly: { total: { unit: 'USD', amount: 1 } } }; });
  assert.equal(calls, 30);
  assert.ok(rows.every((r) => r.state === 'done'));
});

test('control: a 422 without the source_missing code stays a skipped row, the others still plan', async () => {
  let calls = 0;
  const rows = await run(async (route) => { if (route.endsWith('/case-plan')) { calls += 1; throw Object.assign(new Error('no records'), { status: 422, body: {} }); } return {}; });
  assert.equal(calls, 30);
  assert.ok(rows.every((r) => r.state === 'skipped'));
});
