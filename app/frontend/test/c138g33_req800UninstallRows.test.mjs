// REQ-800: the uninstall confirm lists each App once and a failed row never stops the others.
import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('data:text/javascript,' + encodeURIComponent(`export async function resolve(s, c, next) {
  try { return await next(s, c); } catch (e) { if (s.startsWith('.') && !/\\\\.\\\\w+$/.test(s)) return next(s + '.js', c); throw e; }
}`));
const { planRows, runRows } = await import('../src/lib/uninstallMany.js');

const UCS = [{ id: 'N01-U01', name: 'Predict churn' }, { id: 'N01-U02', name: 'Score upsell' }, { id: 'N02-U01', name: 'No app yet' }];
const GOT = { items: [{ use_case_id: 'N01-U01', built: true }, { use_case_id: 'N01-U02', built: true }, { use_case_id: 'N02-U01', built: false }],
  shared: [{ session_id: 7, use_case_id: 'N01-U02', name: 'Score upsell' }, { session_id: 7, use_case_id: 'N03-U01', name: '' }, { session_id: 7, use_case_id: 'N03-U01', name: '' }] };

test('REQ-800: a ticked use case the plan also lists as shared is one row; each sharer is one row', () => {
  const rows = planRows(UCS, '7', GOT);
  assert.deepEqual(rows.map((r) => r.key), ['7|N01-U01', '7|N01-U02', '7|N03-U01']);
  assert.deepEqual(rows.map((r) => r.shared), [false, false, true]);
  assert.equal(rows[2].name, 'N03-U01');
});

test('REQ-800 must-keep: unbuilt use cases are not rows and an empty plan gives no rows', () => {
  assert.equal(planRows(UCS, '7', GOT).some((r) => r.id === 'N02-U01'), false);
  assert.deepEqual(planRows(UCS, '7', {}), []);
});

test('REQ-800: a failed row is marked failed with its message and the other rows still run', async () => {
  const seen = {};
  const ran = [];
  await runRows([{ key: 'a' }, { key: 'b' }, { key: 'c' }], async (r) => { ran.push(r.key); if (r.key === 'b') throw new Error('queue refused'); }, (key, p) => { seen[key] = { ...seen[key], ...p }; });
  assert.deepEqual(ran, ['a', 'b', 'c']);
  assert.equal(seen.a.state, 'done');
  assert.deepEqual(seen.b, { state: 'failed', error: 'queue refused' });
  assert.equal(seen.c.state, 'done');
});
